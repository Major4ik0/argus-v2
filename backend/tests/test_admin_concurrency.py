import asyncio
import os
import unittest
from unittest.mock import patch
from uuid import uuid4


@unittest.skipUnless(os.environ.get("ARGUS_TEST_DATABASE_URL"), "requires disposable PostgreSQL")
class AdminConcurrencyTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        import asyncpg

        from backend.app.services.admin_service import AdminService

        url = os.environ["ARGUS_TEST_DATABASE_URL"]
        self.database = f"argus_test_{uuid4().hex}"
        self.owner = await asyncpg.connect(url)
        self.addAsyncCleanup(self.owner.close)
        await self.owner.execute(f'CREATE DATABASE "{self.database}"')
        self.addAsyncCleanup(self.owner.execute, f'DROP DATABASE "{self.database}"')
        self.first = await asyncpg.connect(url, database=self.database)
        self.addAsyncCleanup(self.first.close)
        self.second = await asyncpg.connect(url, database=self.database)
        self.addAsyncCleanup(self.second.close)
        self.admin1, self.admin2 = AdminService(self.first), AdminService(self.second)
        # Skip local legacy JSON migration. The tests must never touch it.
        with patch("backend.app.services.admin_service.os.path.exists", return_value=False):
            await self.admin1.init_tables_and_seed()
        # The production seed also inserts a built-in root. Keep the fixture
        # independent of its account name and focus on the two competing roots.
        await self.first.execute("DELETE FROM public.argus_users")
        await self.first.execute("""
            INSERT INTO public.argus_users (username, role)
            VALUES ('admin-a', 'admin'), ('admin-b', 'admin'), ('subject', 'user'),
                   ('root-a', 'root'), ('root-b', 'root');
        """)

    async def test_unrelated_permission_edits_survive_and_profile_edit_preserves_them(self):
        await asyncio.gather(
            self.admin1.update_user_permissions(
                'subject', {'tab_audit': True}, merge_permissions=True,
                actor_username='admin-a', actor_role='admin',
            ),
            self.admin2.update_user_permissions(
                'subject', {'tab_tables': True}, merge_permissions=True,
                actor_username='admin-b', actor_role='admin',
            ),
        )
        user = await self.admin1.update_user_permissions(
            'subject', None, full_name='New name', actor_username='admin-b', actor_role='admin',
        )
        self.assertTrue(user['permissions']['tab_audit'])
        self.assertTrue(user['permissions']['tab_tables'])
        self.assertEqual(user['full_name'], 'New name')

    async def test_two_roots_cannot_remove_each_other_concurrently(self):
        from backend.app.services.secure_approval import issue

        disable_code, _ = await issue(self.first, "root-a", "disable_root", "root-b")
        delete_code, _ = await issue(self.first, "root-b", "delete_root", "root-a")
        results = await asyncio.gather(
            self.admin1.update_user_permissions(
                'root-b', None, is_active=False, actor_username='root-a', actor_role='root', root_code=disable_code,
            ),
            self.admin2.delete_user('root-a', actor_username='root-b', actor_role='root', root_code=delete_code),
            return_exceptions=True,
        )
        self.assertEqual(sum(isinstance(result, PermissionError) for result in results), 1, results)
        self.assertEqual(await self.admin1.count_active_roots(), 1)
        remaining = await self.first.fetchval("SELECT username FROM public.argus_users WHERE role='root' AND is_active")
        with self.assertRaises(PermissionError):
            await self.admin1.upsert_user(remaining, remaining, role='user', actor_username=remaining, actor_role='root')

    async def test_reading_historical_utc_timestamp_does_not_change_storage(self):
        from datetime import datetime, timezone

        from backend.app.core.time_format import iso_timestamp

        await self.first.execute("""
            CREATE TABLE historical_clock (legacy timestamp, instant timestamptz);
            INSERT INTO historical_clock VALUES ('2021-12-11 21:05:00', '2021-12-12 00:05:00+03');
        """)
        async with self.first.transaction(readonly=True):
            record = await self.first.fetchrow("SELECT * FROM historical_clock")
            self.assertEqual(iso_timestamp(record["legacy"]), '2021-12-11T21:05:00+00:00')
            self.assertEqual(iso_timestamp(record["legacy"]), iso_timestamp(record["instant"]))
        record = await self.first.fetchrow("SELECT * FROM historical_clock")
        self.assertEqual(record["legacy"], datetime(2021, 12, 11, 21, 5))
        self.assertEqual(record["instant"], datetime(2021, 12, 11, 21, 5, tzinfo=timezone.utc))

    async def test_revocation_is_authoritative_even_with_cached_session(self):
        from fastapi import HTTPException, Request

        from backend.app.core.security import get_current_user, require_admin_tab, require_user_manager
        from backend.app.services.admin_service import get_cached_user

        await self.admin1.remember_session("review-token", "admin-b")
        request = Request({
            "type": "http",
            "method": "GET",
            "headers": [(b"authorization", b"Bearer review-token")],
        })
        actor = await get_current_user(request, self.second)
        await require_admin_tab("tab_logs")(actor)
        require_user_manager(actor)

        await self.admin1.update_user_permissions(
            "admin-b", {"tab_logs": False, "tab_security": False}, merge_permissions=True,
            actor_username="root-a", actor_role="root",
        )
        self.assertFalse(get_cached_user("admin-b")["permissions"]["tab_logs"])
        actor = await get_current_user(request, self.second)
        self.assertTrue(actor.permissions["can_view_admin"])
        with self.assertRaises(HTTPException) as no_logs:
            await require_admin_tab("tab_logs")(actor)
        self.assertEqual(no_logs.exception.status_code, 403)
        with self.assertRaises(HTTPException) as no_users:
            require_user_manager(actor)
        self.assertEqual(no_users.exception.status_code, 403)

        # Simulate another worker deleting the session without touching this
        # process's cache. The existing bearer token must lose access.
        await self.first.execute("DELETE FROM public.argus_sessions WHERE username='admin-b'")
        with self.assertRaises(HTTPException) as no_session:
            await get_current_user(request, self.second)
        self.assertEqual(no_session.exception.status_code, 401)

    async def test_commit_failure_leaves_cached_permissions_unchanged(self):
        import asyncpg

        from backend.app.services.admin_service import get_cached_user

        await self.admin1.get_user_by_username("subject")
        before = get_cached_user("subject")
        await self.first.execute("""
            CREATE FUNCTION reject_test_update() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                RAISE EXCEPTION 'fixture commit failure';
            END;
            $$;
            CREATE CONSTRAINT TRIGGER reject_test_update AFTER UPDATE ON public.argus_users
                DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE PROCEDURE reject_test_update();
        """)
        with self.assertRaisesRegex(asyncpg.RaiseError, "fixture commit failure"):
            await self.admin1.update_user_permissions(
                "subject", {"tab_audit": True}, merge_permissions=True,
                actor_username="admin-a", actor_role="admin",
            )
        self.assertEqual(get_cached_user("subject"), before)
        self.assertFalse((await self.admin2.get_user_by_username("subject"))["permissions"]["tab_audit"])

    async def test_resource_endpoint_checks_revocation_with_released_connection(self):
        from contextlib import asynccontextmanager

        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin

        await self.admin1.update_user_permissions(
            "admin-b", {"tab_monitoring": True}, merge_permissions=True,
            actor_username="root-a", actor_role="root",
        )
        await self.admin1.remember_session("monitor-fixture-token", "admin-b")
        held = False
        snapshots = 0

        @asynccontextmanager
        async def connection():
            nonlocal held
            held = True
            try:
                yield self.second
            finally:
                held = False

        async def collect():
            nonlocal snapshots
            self.assertFalse(held)
            snapshots += 1
            return {"status": "unavailable", "sample": None}

        app = FastAPI(version="2.2.6.5")
        app.include_router(admin.router)
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            with patch.object(admin, "db_connection", connection), patch.object(admin.resource_monitor, "get", collect):
                self.assertEqual((await client.get("/resource-status")).status_code, 401)
                headers = {"Authorization": "Bearer monitor-fixture-token"}
                response = await client.get("/resource-status", headers=headers)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["cache-control"], "no-store")
                self.assertEqual(response.json()["version"], "2.2.6.5")
                await self.admin1.update_user_permissions(
                    "admin-b", {"tab_monitoring": False}, merge_permissions=True,
                    actor_username="root-a", actor_role="root",
                )
                self.assertEqual((await client.get("/resource-status", headers=headers)).status_code, 403)
        self.assertEqual(snapshots, 1)

    async def test_user_directory_search_pagination_and_order(self):
        result = await self.first.execute("""
            INSERT INTO public.argus_users (username, full_name, role, is_active, added_by, created_at)
            SELECT 'directory-' || lpad(i::text, 3, '0'),
                   CASE WHEN i = 1 THEN 'ЁЛКИН 100%_тест' ELSE 'Тестовый пользователь' END,
                   CASE WHEN i % 2 = 0 THEN 'admin' ELSE 'user' END,
                   i % 3 <> 0, 'LDAP', '2026-01-01T00:00:00Z'::timestamptz
            FROM generate_series(1, 120) AS i
        """)
        self.assertEqual(result, "INSERT 0 120")
        args = dict(query="directory-", role=None, active=None, source=None, limit=25, sort="created", direction="asc")
        first = await self.admin1.list_users_page(page=1, **args)
        second = await self.admin1.list_users_page(page=2, **args)
        last = await self.admin1.list_users_page(page=999, **args)
        self.assertEqual((first["total"], first["total_pages"], last["page"]), (120, 5, 5))
        self.assertEqual((len(first["items"]), len(second["items"]), len(last["items"])), (25, 25, 20))
        self.assertEqual(first["items"][-1]["username"], "directory-025")
        self.assertEqual(second["items"][0]["username"], "directory-026")
        self.assertNotIn("permissions", first["items"][0])
        for limit in (10, 25, 50, 100):
            page = await self.admin1.list_users_page(page=1, **(args | {"limit": limit}))
            self.assertEqual(len(page["items"]), limit)
        filtered = await self.admin1.list_users_page(
            page=1, **(args | {"query": "ёЛКИН 100%_", "role": "user", "active": True, "source": "ldap"}),
        )
        self.assertEqual([row["username"] for row in filtered["items"]], ["directory-001"])
        none = await self.admin1.list_users_page(page=1, **(args | {"query": "100%__"}))
        self.assertEqual(none["total"], 0)

    async def test_create_conflict_and_stale_profile_save_preserve_other_edit(self):
        from backend.app.services.admin_service import UserConflictError

        owner = dict(actor_username="root-a", actor_role="root")
        item = await self.admin1.upsert_user("stage3-fixture", "root-a", full_name="Original", create_only=True, **owner)
        with self.assertRaises(UserConflictError):
            await self.admin2.upsert_user("STAGE3-FIXTURE", "root-a", full_name="Duplicate", create_only=True, **owner)
        saved = await self.admin2.update_user_permissions(
            "stage3-fixture", None, full_name="Committed", expected_updated_at=item["updated_at"], **owner,
        )
        with self.assertRaises(UserConflictError):
            await self.admin1.update_user_permissions(
                "stage3-fixture", None, full_name="Stale", expected_updated_at=item["updated_at"], **owner,
            )
        with self.assertRaises(UserConflictError):
            await self.admin1.delete_user("stage3-fixture", expected_updated_at=item["updated_at"], **owner)
        self.assertEqual((await self.admin1.get_user_by_username("stage3-fixture"))["full_name"], "Committed")
        self.assertTrue(await self.admin1.delete_user("stage3-fixture", expected_updated_at=saved["updated_at"], **owner))

    async def test_user_directory_http_security_and_validation(self):
        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin

        await self.admin1.remember_session("directory-token", "admin-b")
        async def connection():
            yield self.second

        app = FastAPI()
        app.include_router(admin.router)
        app.dependency_overrides[admin.get_db_connection] = connection
        headers = {"Authorization": "Bearer directory-token"}
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/users/page", headers=headers, params={"limit": 25, "sort": "name"})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.headers["cache-control"], "no-store")
            self.assertEqual(response.json()["limit"], 25)
            response = await client.get("/users/detail", headers=headers, params={"username": "subject"})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertIn("permissions", response.json())
            self.assertNotIn("tavern_access", response.json())
            for params in ({"sort": "id DESC"}, {"limit": 72}, {"page": 0}):
                self.assertEqual((await client.get("/users/page", headers=headers, params=params)).status_code, 422)
            self.assertEqual((await client.get("/users/page")).status_code, 401)
            await self.admin1.update_user_permissions(
                "admin-b", {"tab_security": False}, merge_permissions=True, actor_username="root-a", actor_role="root",
            )
            for path in ("/users/page", "/users/detail?username=subject"):
                self.assertEqual((await client.get(path, headers=headers)).status_code, 403)

    async def test_root_elevation_still_requires_single_use_code(self):
        owner = dict(actor_username="root-a", actor_role="root")
        with self.assertRaises(PermissionError):
            await self.admin1.update_user_permissions("subject", None, role="root", **owner)
        code, _expires = await self.admin1.create_root_code(created_by="root-a", target_username="subject")
        result = await self.admin2.update_user_permissions("subject", None, role="root", root_code=code, **owner)
        self.assertEqual(result["role"], "root")
        with self.assertRaises(PermissionError):
            await self.admin1.update_user_permissions("admin-b", None, role="root", root_code=code, **owner)

    async def test_cyrillic_directory_search_with_c_locale(self):
        import asyncpg

        from backend.app.services.admin_service import AdminService

        name = f"argus_c_locale_{uuid4().hex}"
        await self.owner.execute(f"""CREATE DATABASE "{name}" TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'""")
        self.addAsyncCleanup(self.owner.execute, f'DROP DATABASE "{name}"')
        conn = await asyncpg.connect(os.environ["ARGUS_TEST_DATABASE_URL"], database=name)
        self.addAsyncCleanup(conn.close)
        service = AdminService(conn)
        with patch("backend.app.services.admin_service.os.path.exists", return_value=False):
            await service.init_tables_and_seed()
        await conn.execute("""
            INSERT INTO public.argus_users (username, full_name)
            VALUES ('c-fixture', 'ЁЛКИН 100%_тест')
        """)
        page = await service.list_users_page(
            query="ёЛКИН 100%_", role=None, active=True, source=None,
            page=1, limit=25, sort="name", direction="asc",
        )
        self.assertEqual([row["username"] for row in page["items"]], ["c-fixture"])

    async def test_stage004_code_binding_expiration_and_parallel_use(self):
        from backend.app.services.secure_approval import consume, issue

        params = {"host": "pg.fixture.test", "password": "fixture-password", "port": 5432}
        code, _ = await issue(self.first, "root-a", "database", "primary", params)
        async def try_code(conn, value, actor="root-a", action="database", target="primary", proposed=params):
            async with conn.transaction():
                return await consume(conn, value, actor, action, target, proposed)
        self.assertFalse(await try_code(self.second, code, actor="root-b"))
        self.assertFalse(await try_code(self.second, code, action="source_database", target="secondary"))
        self.assertFalse(await try_code(self.second, code, proposed={**params, "port": 5433}))
        self.assertFalse(await try_code(self.second, code, target="wrong"))
        self.assertEqual(sorted(await asyncio.gather(try_code(self.first, code), try_code(self.second, code))), [False, True])
        # A separate initiator exercises expiration after the first window reached its limit.
        stale, _ = await issue(self.first, "root-b", "grant_root", "subject")
        await self.first.execute("UPDATE public.argus_system_codes SET expires_at = NOW() - INTERVAL '1 second' WHERE purpose='grant_root'")
        self.assertFalse(await try_code(self.second, stale, actor="root-b", action="grant_root", target="subject", proposed=None))
        audit = await self.first.fetchval("SELECT string_agg(details_json::text, ' ') FROM public.argus_audit_log")
        self.assertIn("declined", audit)
        self.assertIn("confirmed", audit)
        self.assertNotIn(code, audit)
        self.assertNotIn(params["password"], audit)

    async def test_stage004_attempt_limit_persists_on_rejected_account_changes(self):
        from backend.app.services.secure_approval import issue

        owner = dict(actor_username="root-a", actor_role="root")
        for _ in range(6):
            with self.assertRaises(PermissionError):
                await self.admin1.update_user_permissions(
                    "subject", None, role="root", root_code="ARGUS-INVALID", **owner,
                )
        valid, _ = await issue(self.first, "root-a", "grant_root", "subject")
        with self.assertRaises(PermissionError):
            await self.admin1.update_user_permissions("subject", None, role="root", root_code=valid, **owner)
        self.assertEqual(await self.first.fetchval(
            "SELECT attempts FROM public.argus_approval_attempts WHERE initiator='root-a'"), 7)
        self.assertEqual((await self.admin1.get_user_by_username("subject"))["role"], "user")

    async def test_stage004_legacy_migration_and_inheritance(self):
        import json

        await self.first.execute("UPDATE public.argus_users SET permissions=$1::jsonb WHERE username='subject'",
                                 json.dumps({"tab_monitoring": True, "can_view_journal": False}))
        before = (await self.admin1.get_user_by_username("subject"))["permissions"]
        with patch("backend.app.services.admin_service.os.path.exists", return_value=False):
            await self.admin1.init_tables_and_seed()
        migrated = await self.admin1.get_user_by_username("subject")
        self.assertEqual(before, migrated["permissions"])
        self.assertEqual(migrated["permission_overrides"]["tab_monitoring"], True)
        await self.first.execute("""
            INSERT INTO public.argus_roles (id,name,permissions) VALUES ('role_fixture','Fixture role','{"tab_logs":true}')
        """)
        kwargs = dict(actor_username="root-a", actor_role="root")
        assigned = await self.admin1.update_user_permissions("subject", None, role="role_fixture", **kwargs)
        self.assertEqual(assigned["permission_overrides"], migrated["permission_overrides"])
        self.assertTrue(assigned["permissions"]["tab_logs"])
        reset = await self.admin1.update_user_permissions("subject", None, reset_permissions=True, **kwargs)
        self.assertEqual(reset["permission_overrides"], {})
        self.assertFalse(reset["permissions"]["tab_monitoring"])
        self.assertTrue(reset["permissions"]["tab_logs"])
        await self.first.execute("UPDATE public.argus_roles SET permissions='{}' WHERE id='role_fixture'")
        self.assertFalse((await self.admin2.get_user_by_username("subject"))["permissions"]["tab_logs"])

    async def test_stage004_direct_api_delegation_catalogue_and_bulk(self):
        from contextlib import asynccontextmanager

        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin, sync
        from backend.app.services import protected_config

        await self.admin1.remember_session("actor-root", "root-a")
        manager = dict(actor_username="root-a", actor_role="root")
        await self.admin1.update_user_permissions("admin-a", {"tab_logs": False}, merge_permissions=True, **manager)
        await self.admin1.remember_session("actor-admin", "admin-a")
        async def connection():
            yield self.second
        @asynccontextmanager
        async def auth_connection():
            yield self.second

        config_db = patch.object(protected_config, "db_connection", auth_connection)
        config_db.start()
        self.addCleanup(config_db.stop)
        app = FastAPI()
        app.include_router(admin.router)
        app.include_router(sync.router, prefix="/sync")
        app.dependency_overrides[admin.get_db_connection] = connection
        root = {"Authorization": "Bearer actor-root"}
        delegated = {"Authorization": "Bearer actor-admin"}
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            for path, body in (
                ("/users/add", {"username": "denied", "role": "root"}),
                ("/users/subject", {"role": "root"}),
                ("/users/admin-a/permissions", {"permission_patch": {"tab_logs": True}}),
                ("/users/subject/permissions", {"permission_patch": {"tab_logs": True}}),
                ("/users/subject/permissions", {"permission_patch": {"tab_security": True}}),
                ("/sync/config", {"host": "pg.fixture.test", "user": "fixture", "db_name": "fixture"}),
                ("/sync/test-connection", {"host": "pg.fixture.test", "user": "fixture", "db_name": "fixture"}),
            ):
                method = "POST" if path.endswith(("add", "test-connection")) else "PUT"
                response = await client.request(method, path, headers=delegated, json=body)
                self.assertEqual(response.status_code, 403, (path, response.text))
            self.assertEqual((await client.delete("/access-control/roles/root", headers=root)).status_code, 403)
            created = await client.post("/access-control/roles", headers=root, json={"name": "Fixture", "permissions": {"tab_monitoring": True}})
            self.assertEqual(created.status_code, 201, created.text)
            identifier = created.json()["id"]
            config = "/access-control/bulk/"
            body = {"operation": "role", "role": identifier, "usernames": ["subject"]}
            preview = await client.post(config + "preview", headers=root, json=body)
            self.assertEqual(preview.status_code, 200, preview.text)
            await self.admin1.update_user_permissions("subject", None, full_name="Concurrent update", **manager)
            self.assertEqual((await client.post(config + "apply", headers=root, json={
                **body, "revision": preview.json()["revision"],
            })).status_code, 409)
            preview = await client.post(config + "preview", headers=root, json=body)
            updated = await client.post(config + "apply", headers=root, json={
                **body, "revision": preview.json()["revision"],
            })
            self.assertEqual(updated.json()["updated"], 1, updated.text)
            self.assertEqual((await client.delete(f"/access-control/roles/{identifier}", headers=root)).status_code, 409)
            template = await client.post("/access-control/templates", headers=root,
                                         json={"name": "Audit fixture", "permissions": {"tab_audit": True}})
            self.assertEqual(template.status_code, 201, template.text)
            copied = await client.post(f"/access-control/templates/{template.json()['id']}/copy",
                                       headers=root, json={"name": "Copy fixture"})
            self.assertEqual(copied.status_code, 201, copied.text)
            body = {"operation": "template", "template": copied.json()["id"], "usernames": ["subject"]}
            preview = await client.post(config + "preview", headers=root, json=body)
            self.assertEqual(preview.status_code, 200, preview.text)
            updated = await client.post(config + "apply", headers=root, json={**body, "revision": preview.json()["revision"]})
            self.assertEqual(updated.json()["updated"], 1, updated.text)
            self.assertEqual((await client.post(config + "preview", headers=root, json={
                "operation": "copy", "source": "root-b", "keys": ["tab_security"], "usernames": ["subject"],
            })).status_code, 403)
            for op in ("role", "disable"):
                self.assertEqual((await client.post(config + "preview", headers=root, json={
                    "operation": op, "role": "root", "usernames": ["root-b"],
                })).status_code, 403)

    async def test_stage004_bad_service_credentials_leave_previous_configuration(self):
        from contextlib import asynccontextmanager
        from unittest.mock import AsyncMock

        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin, sync
        from backend.app.services import protected_config
        from backend.app.services.secure_approval import issue

        await self.admin1.remember_session("service-root", "root-a")
        async def dependency():
            yield self.second

        @asynccontextmanager
        async def connection():
            yield self.second

        app = FastAPI()
        app.include_router(admin.router)
        app.include_router(sync.router, prefix="/sync")
        app.dependency_overrides[admin.get_db_connection] = dependency
        from urllib.parse import urlsplit
        database_url = urlsplit(os.environ["ARGUS_TEST_DATABASE_URL"])
        postgres = {"host": database_url.hostname or "127.0.0.1", "port": database_url.port or 5432,
                    "user": database_url.username or "postgres", "db_name": self.database,
                    "password": "incorrect fixture password"}
        directory = {"ad_server": "ldap.fixture.test", "ad_domain": "fixture.test"}
        writes = []
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            for action, target, path, method, params, extra in (
                ("database", "primary", "/database/save", "POST", postgres, {}),
                ("source_database", "secondary", "/sync/config", "PUT", {**postgres, "enabled": True}, {}),
                ("ldap", "directory", "/security/config", "POST", directory, {"verification_password": "fixture password"}),
            ):
                code, _ = await issue(self.first, "root-a", action, target, params)
                headers = {"Authorization": "Bearer service-root", "X-Argus-Approval": code}
                with patch.object(protected_config, "db_connection", connection), patch.object(
                    admin, "authenticate_ad_with_profile", AsyncMock(return_value=(False, None))
                ), patch.object(admin, "write_db_config_file", writes.append), patch.object(
                    admin, "write_security_config_file", writes.append
                ), patch.object(sync, "write_source_db_config_file", writes.append):
                    response = await client.request(method, path, json={**params, **extra}, headers=headers)
                self.assertEqual(response.status_code, 422, (path, response.text))
                self.assertNotIn("incorrect fixture password", response.text)
        self.assertEqual(writes, [])

    async def test_stage004_directory_and_bounded_selection_at_scale(self):
        import json
        import math
        import time

        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin

        await self.admin1.remember_session("scale-root", "root-a")

        async def connection():
            yield self.second

        app = FastAPI()
        app.include_router(admin.router)
        app.dependency_overrides[admin.get_db_connection] = connection
        headers = {"Authorization": "Bearer scale-root"}
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test", headers=headers) as client:
            for size in (5000, 10000):
                await self.first.execute("""
                    INSERT INTO public.argus_users (username, full_name)
                    SELECT 'stage4-load-' || i, 'Синтетический пользователь ' || i
                    FROM generate_series($1::int, $2::int) AS i
                """, size - 4999, size)
                await self.first.execute("ANALYZE public.argus_users")
                directory = "/users/page?q=stage4-load-&limit=25&sort=login"
                await client.get(directory)
                elapsed = []
                for _ in range(24):
                    started = time.perf_counter()
                    response = await client.get(directory)
                    elapsed.append((time.perf_counter() - started) * 1000)
                    self.assertEqual(response.status_code, 200, response.text)
                    self.assertEqual(response.json()["total"], size)
                    self.assertEqual(len(response.json()["items"]), 25)
                elapsed.sort()
                preview = "/access-control/bulk/preview"
                body = {"operation": "permissions", "permissions": {"tab_monitoring": True},
                        "usernames": [f"stage4-load-{i}" for i in range(size - 99, size + 1)]}
                started = time.perf_counter()
                plan = await client.post(preview, json=body)
                preview_ms = (time.perf_counter() - started) * 1000
                self.assertEqual(plan.status_code, 200, plan.text)
                self.assertEqual(plan.json()["count"], 100)
                started = time.perf_counter()
                applied = await client.post("/access-control/bulk/apply", json={**body, "revision": plan.json()["revision"]})
                apply_ms = (time.perf_counter() - started) * 1000
                self.assertEqual(applied.status_code, 200, applied.text)
                self.assertEqual(applied.json()["updated"], 100)
                self.assertEqual((await client.post(preview, json={
                    **body, "usernames": [*body["usernames"], "subject"],
                })).status_code, 422)
                print("STAGE004_SCALE", json.dumps({
                    "size": size, "bytes": len(response.content), "p50_ms": round(elapsed[11], 2),
                    "p95_ms": round(elapsed[math.ceil(.95 * len(elapsed)) - 1], 2),
                    "preview_100_ms": round(preview_ms, 2), "apply_100_ms": round(apply_ms, 2),
                }), flush=True)

    async def test_stage004_primary_database_prepares_backup_before_switch(self):
        from contextlib import asynccontextmanager
        from urllib.parse import unquote, urlsplit
        from unittest.mock import AsyncMock, Mock

        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1 import admin
        from backend.app.services import protected_config
        from backend.app.services.game_restrictions import ensure_game_restrictions
        from backend.app.services.secure_approval import issue

        database_url = urlsplit(os.environ["ARGUS_TEST_DATABASE_URL"])
        if not database_url.hostname:
            self.skipTest("requires TCP credentials for the candidate PostgreSQL pool")
        await self.first.execute("""
            CREATE TABLE public.kiosk_settings (key text);
            CREATE TABLE public.nnz_schedule (sheid integer);
            CREATE TABLE public.argus_variant_calendar (variant_id integer);
        """)
        await ensure_game_restrictions(self.first)
        await self.admin1.remember_session("switch-fixture-root", "root-a")

        @asynccontextmanager
        async def connection():
            yield self.second

        async def dependency():
            yield self.second

        app = FastAPI()
        app.include_router(admin.router)
        app.dependency_overrides[admin.get_db_connection] = dependency
        postgres = {
            "host": database_url.hostname, "port": database_url.port or 5432,
            "user": unquote(database_url.username or "postgres"), "db_name": self.database,
            "password": unquote(database_url.password or ""),
        }
        code, _ = await issue(self.first, "root-a", "database", "primary", postgres)
        writes = []
        previous_pool = Mock(close=AsyncMock())
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            with patch.object(protected_config, "db_connection", connection), patch.object(
                admin.db_module, "pool", previous_pool
            ), patch.object(type(admin.settings), "apply_custom_db_config"), patch.object(
                admin, "_write_json_file", lambda path, data: writes.append((path.name, data))
            ), patch.object(
                admin, "write_db_config_file", lambda data: writes.append(("db_config.json", data))
            ), patch.object(admin.face_recognition_service, "load_biometrics_from_db", AsyncMock()):
                try:
                    response = await client.post("/database/save", json=postgres, headers={
                        "Authorization": "Bearer switch-fixture-root", "X-Argus-Approval": code,
                    })
                    self.assertEqual(response.status_code, 200, response.text)
                    self.assertNotEqual(admin.db_module.pool, previous_pool)
                    async with admin.db_module.pool.acquire() as candidate:
                        self.assertEqual(await candidate.fetchval("SELECT current_database()"), self.database)
                    previous_pool.close.assert_awaited_once()
                    self.assertEqual([name for name, _ in writes], ["db_config.previous.json", "db_config.json"])
                    self.assertEqual(writes[1][1], {**postgres, "_argus_approved": True})
                finally:
                    if admin.db_module.pool is not previous_pool:
                        await admin.db_module.pool.close()

    async def test_live_notifications_commit_rollback_and_old_sessions(self):
        import json

        notices = asyncio.Queue()

        def notified(_conn, _pid, _channel, payload):
            notices.put_nowait(json.loads(payload))

        await self.second.add_listener("argus_access_changed", notified)
        self.addAsyncCleanup(self.second.remove_listener, "argus_access_changed", notified)
        await self.admin1.remember_session("live-a-fixture", "subject")
        await self.admin1.remember_session("live-b-fixture", "subject")
        with self.assertRaises(RuntimeError):
            async with self.first.transaction():
                await self.first.execute("UPDATE public.argus_users SET is_active=false WHERE username='subject'")
                self.assertTrue(notices.empty())
                raise RuntimeError("fixture rollback")
        with self.assertRaises(TimeoutError):
            await asyncio.wait_for(notices.get(), .15)
        self.assertEqual(await self.admin1.resolve_session("live-a-fixture"), "subject")
        await self.first.execute("UPDATE public.argus_users SET is_active=false WHERE username='subject'")
        self.assertEqual(await asyncio.wait_for(notices.get(), 2), {"user": "subject"})
        with self.assertRaises(PermissionError):
            await self.admin1.remember_session("after-disable-fixture", "subject")
        await self.first.execute("UPDATE public.argus_users SET is_active=true WHERE username='subject'")
        self.assertIsNone(await self.admin1.resolve_session("live-a-fixture"))
        self.assertIsNone(await self.admin1.resolve_session("live-b-fixture"))
        await self.admin1.remember_session("new-login-fixture", "subject")
        self.assertEqual(await self.admin1.resolve_session("new-login-fixture"), "subject")

    async def test_live_parallel_changes_emit_separate_account_and_role_updates(self):
        import json

        notices = asyncio.Queue()

        def notified(_conn, _pid, _channel, payload):
            notices.put_nowait(json.loads(payload))

        await self.second.add_listener("argus_access_changed", notified)
        self.addAsyncCleanup(self.second.remove_listener, "argus_access_changed", notified)
        await self.first.execute("""
            INSERT INTO public.argus_roles (id,name,permissions) VALUES ('role_fixture','Fixture','{}')
        """)
        import asyncpg
        another = await asyncpg.connect(os.environ["ARGUS_TEST_DATABASE_URL"], database=self.database)
        self.addAsyncCleanup(another.close)
        await asyncio.gather(
            self.first.execute("UPDATE public.argus_users SET role='laborant' WHERE username='subject'"),
            another.execute("UPDATE public.argus_roles SET permissions='{\"tab_audit\":true}' WHERE id='role_fixture'"),
        )
        events = [await asyncio.wait_for(notices.get(), 2) for _ in range(2)]
        self.assertCountEqual(events, [{"user": "subject"}, {"role": "role_fixture"}])

    async def test_stage005_list_and_scoped_revocation(self):
        import json
        from fastapi import FastAPI
        from httpx import ASGITransport, AsyncClient

        from backend.app.api.v1.sessions import router
        from backend.app.core.database import get_db_connection
        from backend.app.services.secure_approval import issue

        app = FastAPI()
        app.include_router(router, prefix="/sessions")
        app.dependency_overrides[get_db_connection] = lambda: self.first
        notices = asyncio.Queue()

        def notified(_conn, _pid, _channel, payload):
            notices.put_nowait(json.loads(payload))

        await self.second.add_listener("argus_access_changed", notified)
        self.addAsyncCleanup(self.second.remove_listener, "argus_access_changed", notified)
        for token, name in [
            ("owner", "root-a"), ("another-root", "root-b"), ("admin", "admin-a"),
            ("device-a", "subject"), ("device-b", "subject"),
        ]:
            await self.admin1.remember_session(token, name, ip="192.0.2.14", client_os="Windows 7")
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://fixture") as client:
            owner = {"Authorization": "Bearer owner"}
            admin = {"Authorization": "Bearer admin"}
            self.assertEqual((await client.get("/sessions", headers=admin)).status_code, 403)
            listed = await client.get("/sessions?size=10&ip=192.0.2.14", headers=owner)
            self.assertEqual(listed.status_code, 200, listed.text)
            rows = listed.json()["items"]
            self.assertEqual(len(rows), 5)
            self.assertEqual(sum(row["own"] for row in rows), 1)
            self.assertNotIn("token_hash", listed.text)
            subject = next(row["public_id"] for row in rows if row["username"] == "subject")
            root = next(row["public_id"] for row in rows if row["username"] == "root-b")
            await self.first.execute("""
                UPDATE public.argus_users
                SET permission_overrides = '{"tab_sessions":true,"can_manage_sessions":true}'
                WHERE username = 'admin-a'
            """)
            self.assertEqual(await asyncio.wait_for(notices.get(), 2), {"user": "admin-a"})
            self.assertEqual((await client.post(f"/sessions/{root}/end", headers=admin, json={})).status_code, 403)
            self.assertEqual((await client.post(f"/sessions/{root}/end", headers=owner, json={})).status_code, 403)

            ended = await client.post(f"/sessions/{subject}/end", headers=owner, json={})
            self.assertEqual(ended.json(), {"ended": 1, "own": False})
            self.assertEqual(await asyncio.wait_for(notices.get(), 2), {"user": "subject", "session": subject})
            valid = [await self.admin2.resolve_session(token) for token in ("device-a", "device-b")]
            self.assertCountEqual(valid, [None, "subject"])
            remaining = (await client.get("/sessions?search=subject", headers=owner)).json()["items"][0]
            self.assertEqual((await client.post(
                f"/sessions/{remaining['public_id']}/end", headers=owner, json={"all_sessions": True},
            )).json()["ended"], 1)
            self.assertIsNone(await self.admin2.resolve_session("device-a"))
            self.assertIsNone(await self.admin2.resolve_session("device-b"))
            self.assertTrue((await self.admin1.get_user_by_username("subject"))["is_active"])
            history = (await client.get(f"/sessions/{subject}/history", headers=owner)).json()
            self.assertEqual([entry["event"] for entry in history], ["login", "terminated"])
            self.assertEqual(history[-1]["actor"], "root-a")
            code, _ = await issue(self.first, "root-a", "end_root_session", "root-b", {"session": root})
            denied = await client.post(f"/sessions/{root}/end", headers=owner,
                                      json={"approval_code": code, "all_sessions": True})
            self.assertEqual(denied.status_code, 403)
            allowed = await client.post(f"/sessions/{root}/end", headers=owner, json={"approval_code": code})
            self.assertEqual(allowed.json()["ended"], 1)
            self.assertIsNone(await self.admin2.resolve_session("another-root"))

    async def test_stage005_history_reasons_and_peer_ip(self):
        from fastapi import Request
        from backend.app.services.session_manager import peer_ip

        request = Request({
            "type": "http", "client": ("192.0.2.20", 50000),
            "headers": [(b"x-forwarded-for", b"203.0.113.8")],
        })
        self.assertEqual(peer_ip(request), "192.0.2.20")
        await self.admin1.remember_session("logged-out", "subject")
        await self.admin1.revoke_session("logged-out")
        await self.admin1.remember_session("expired", "subject", ttl_hours=-1)
        self.assertIsNone(await self.admin1.resolve_session("expired"))
        await self.admin1.remember_session("disabled", "subject")
        await self.admin1.update_user_permissions(
            "subject", None, is_active=False, actor_username="root-a",
        )
        self.assertIsNone(await self.admin2.resolve_session("disabled"))
        rows = await self.first.fetch("""
            SELECT event, actor FROM public.argus_session_history WHERE username='subject' AND event <> 'login'
        """)
        self.assertCountEqual([tuple(row) for row in rows], [
            ("logout", None), ("expired", None), ("account_disabled", "root-a"),
        ])

    async def test_stage005_migration_preserves_preexisting_session(self):
        from backend.app.services.admin_service import token_digest

        await self.first.execute("""
            DROP TRIGGER argus_session_end ON public.argus_sessions;
            ALTER TABLE public.argus_sessions DROP COLUMN public_id, DROP COLUMN login_ip,
                DROP COLUMN last_ip, DROP COLUMN last_contact_at, DROP COLUMN last_activity_at,
                DROP COLUMN client_os, DROP COLUMN client_browser;
        """)
        token = "stage004-existing-fixture"
        await self.first.execute("""
            INSERT INTO public.argus_sessions (token_hash, username, expires_at)
            VALUES ($1, 'subject', now() + interval '1 day')
        """, token_digest(token))
        with patch("backend.app.services.admin_service.os.path.exists", return_value=False):
            await self.admin1.init_tables_and_seed()
        migrated = await self.first.fetchrow("""
            SELECT public_id, login_ip, last_activity_at FROM public.argus_sessions WHERE token_hash = $1
        """, token_digest(token))
        self.assertIsNotNone(migrated["public_id"])
        self.assertIsNone(migrated["login_ip"])
        self.assertIsNone(migrated["last_activity_at"])
        self.assertEqual(await self.admin2.resolve_session(token), "subject")
