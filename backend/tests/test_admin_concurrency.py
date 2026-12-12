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
