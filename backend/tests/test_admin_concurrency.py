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
