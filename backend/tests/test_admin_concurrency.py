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
        results = await asyncio.gather(
            self.admin1.update_user_permissions(
                'root-b', None, is_active=False, actor_username='root-a', actor_role='root',
            ),
            self.admin2.delete_user('root-a', actor_username='root-b', actor_role='root'),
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
                DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION reject_test_update();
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
