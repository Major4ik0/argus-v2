"""Upgrade, rollback and health checks against a disposable PostgreSQL."""
import asyncio
import json
import os
import unittest
from contextlib import asynccontextmanager
from datetime import date
from unittest.mock import AsyncMock, mock_open, patch
from uuid import uuid4

import asyncpg
from fastapi import FastAPI, WebSocket
from httpx import ASGITransport, AsyncClient

from backend.app.api.v1 import live_access
from backend.app.api.v1.sessions import router
from backend.app.core import database
from backend.app.repositories.schedule import ScheduleRepository
from backend.app.services.admin_service import AdminService, token_digest


LEGACY_SCHEDULE = """
CREATE TABLE public.people (mid int PRIMARY KEY, lastname text, firstname text, patronymic text);
CREATE TABLE public.studyyears (school_year int PRIMARY KEY, name text, number int);
CREATE TABLE public.nnz_schedule_variants (sh_var_id int PRIMARY KEY, sh_var_name text, s_year_id int);
CREATE TABLE public.kiosk_settings (key varchar(50) PRIMARY KEY, value text NOT NULL);
INSERT INTO public.people VALUES (1, 'Тест', 'Иван', '');
INSERT INTO public.studyyears VALUES (35, '2026', 26);
INSERT INTO public.nnz_schedule_variants VALUES (1, 'Неделя (07.12.2026)', 35);
INSERT INTO public.kiosk_settings VALUES ('camera_source', 'synthetic');
"""
LEGACY_AUTH = """
CREATE TABLE public.argus_users (
    id serial PRIMARY KEY, username varchar(100) NOT NULL UNIQUE,
    full_name varchar(255) NOT NULL DEFAULT '', role varchar(32) NOT NULL DEFAULT 'user',
    permissions jsonb NOT NULL DEFAULT '{}', is_active bool NOT NULL DEFAULT true,
    added_by varchar(100) NOT NULL DEFAULT 'fixture', created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.argus_sessions (
    token_hash varchar(64) PRIMARY KEY, username varchar(100) NOT NULL,
    expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.argus_users (username, full_name, role)
VALUES ('schema-root', 'Синтетический администратор', 'root'), ('admin', 'Доменная учётная запись', 'user');
"""


@unittest.skipUnless(os.environ.get("ARGUS_TEST_DATABASE_URL"), "requires disposable PostgreSQL")
class SchemaReadinessTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
        name = "argus_schema_test_" + uuid4().hex
        owner = await asyncpg.connect(dsn)
        self.addAsyncCleanup(owner.close)
        await owner.execute(f'CREATE DATABASE "{name}"')
        self.addAsyncCleanup(owner.execute, f'DROP DATABASE "{name}"')
        self.conn = await asyncpg.connect(dsn, database=name)
        self.addAsyncCleanup(self.conn.close)
        await self.conn.execute(LEGACY_SCHEDULE + LEGACY_AUTH)
        self.token = "schema-test-fixture"
        await self.conn.execute("""
            INSERT INTO public.argus_sessions (token_hash, username, expires_at)
            VALUES ($1,'schema-root',now()+interval '1 day')
        """, token_digest(self.token))
        self.enterContext(patch("backend.app.services.admin_service.os.path.isfile", return_value=False))
        self.enterContext(patch.object(database, "sync_teacher_photos_storage", AsyncMock()))

    async def upgrade(self):
        await database.initialize_schema(self.conn)

    async def test_old_schema_and_partial_session_migration_preserve_data(self):
        await self.conn.execute("""
            ALTER TABLE public.argus_sessions ADD COLUMN public_id uuid;
            INSERT INTO public.argus_sessions VALUES
                ('kept-digest','admin',now()+interval '1 day',now(),'fcf58066-3095-49f7-8cb9-2bf71a79da67');
            CREATE TABLE public.argus_named_networks (
                id bigserial PRIMARY KEY, name text NOT NULL, prefix cidr NOT NULL
            );
            INSERT INTO public.argus_named_networks (name, prefix) VALUES ('partial','192.0.2.0/24');
        """)
        await self.upgrade()
        before = await self.conn.fetch("SELECT token_hash, public_id FROM public.argus_sessions ORDER BY token_hash")
        self.assertEqual(len(before), 2)
        identifiers = {row["token_hash"]: row["public_id"] for row in before}
        self.assertTrue(all(identifiers.values()))
        self.assertEqual(str(identifiers["kept-digest"]), "fcf58066-3095-49f7-8cb9-2bf71a79da67")
        await self.conn.execute("ALTER TABLE public.argus_session_history DROP COLUMN actor")
        await self.upgrade()
        await database.validate_service_schema(self.conn)
        self.assertEqual(await self.conn.fetch(
            "SELECT token_hash, public_id FROM public.argus_sessions ORDER BY token_hash",
        ), before)
        self.assertEqual(await AdminService(self.conn).resolve_session(self.token), "schema-root")
        self.assertEqual(await self.conn.fetchval("SELECT full_name FROM public.argus_users WHERE username='admin'"),
                         "Доменная учётная запись")
        self.assertEqual(await self.conn.fetchval("SELECT value FROM public.kiosk_settings WHERE key='camera_source'"), "synthetic")
        self.assertEqual(await self.conn.fetchval("SELECT lastname FROM public.people WHERE mid=1"), "Тест")
        self.assertEqual(await self.conn.fetchval("""
            SELECT host(network(prefix)) FROM public.argus_named_networks
            WHERE id=1 AND name='partial' AND enabled AND changed_by='migration'
        """), "192.0.2.0")

    async def test_schedule_lookup_and_lessons_after_schema_upgrade(self):
        await self.conn.execute("""
            CREATE TABLE public.nnz_schedule (
                sheid int PRIMARY KEY, day_of_week int, period int, gid int, cid int, pair_type_id int,
                sh_var_id int, idcathedra int, teacher_mid int[], rid int[]
            );
            CREATE TABLE public.courses (cid int, alias text, title text);
            CREATE TABLE public.eventtools (typeid int, alias text);
            CREATE TABLE public.groupname (gid int, name text, idfaculty int);
            CREATE TABLE public.fuculty (idfaculty int, "shortName" text, color text);
            CREATE TABLE public.faculty_colors (idfaculty int, color text);
            CREATE TABLE public.periods (lid int, name text);
            CREATE TABLE public.rooms (rid int, short_name text);
            INSERT INTO public.courses VALUES (1, 'Физика', 'Физика');
            INSERT INTO public.rooms VALUES (1, 'А-101');
            INSERT INTO public.nnz_schedule VALUES (11, 1, 1, 1, 1, 1, 1, 1, ARRAY[1], ARRAY[1]);
        """)
        await self.upgrade()
        schedule = ScheduleRepository(self.conn)
        day = date(2026, 12, 7)
        self.assertEqual(await schedule.get_study_year_id_by_date(day), 35)
        self.assertEqual(await schedule.get_sh_var_id_by_date(day), 1)
        rows = await schedule.get_schedule(teacher_id=1, sh_var_id=1)
        self.assertEqual([(row["sheid"], row["course_title"]) for row in rows], [(11, "Физика")])

    async def test_uuid_function_absent_fallback_keeps_old_insert_compatible(self):
        from backend.app.services import session_manager

        # On PostgreSQL 12 the real catalog probe selects the fallback. On
        # newer servers reproduce an unavailable or non-executable function.
        async def fallback(conn):
            class WithoutGenerator:
                async def fetchval(self, _query):
                    return None
            return await lookup(WithoutGenerator())

        lookup = session_manager.session_uuid_default
        with patch.object(session_manager, 'session_uuid_default', side_effect=fallback):
            await self.upgrade()
        identifier = await self.conn.fetchval("""
            INSERT INTO public.argus_sessions (token_hash,username,expires_at)
            VALUES ('older-writer','schema-root', now()+interval '1 hour') RETURNING public_id
        """)
        self.assertIsNotNone(identifier)
        await AdminService(self.conn).remember_session("new-writer", "schema-root")
        self.assertEqual(await self.conn.fetchval("SELECT count(DISTINCT public_id) FROM public.argus_sessions"), 3)
        await database.validate_service_schema(self.conn)

    async def test_failure_after_session_ddl_rolls_back_whole_schema(self):
        await self.conn.execute("DROP TABLE public.studyyears")
        with self.assertRaises(asyncpg.UndefinedTableError):
            await self.upgrade()
        self.assertIsNone(await self.conn.fetchval("SELECT to_regclass('public.argus_session_history')"))
        self.assertFalse(await self.conn.fetchval("""
            SELECT EXISTS(SELECT FROM information_schema.columns WHERE
                table_schema='public' AND table_name='argus_sessions' AND column_name='public_id')
        """))
        self.assertEqual(await self.conn.fetchval("SELECT count(*) FROM public.argus_sessions"), 1)
        await self.conn.execute("CREATE TABLE public.studyyears (school_year int PRIMARY KEY, name text, number int)")
        await self.upgrade()
        await database.validate_service_schema(self.conn)

    async def test_legacy_admin_import_is_recorded_only_after_commit(self):
        await self.conn.execute("DROP TABLE public.studyyears")
        with (patch("backend.app.services.admin_service.os.path.isfile", return_value=True),
              patch("builtins.open", mock_open(read_data='[{"username":"fixture-import","role":"admin"}]'))):
            with self.assertRaises(asyncpg.UndefinedTableError):
                await self.upgrade()
            self.assertIsNone(await self.conn.fetchval("SELECT to_regclass('public.argus_schema_migrations')"))
            await self.conn.execute("CREATE TABLE public.studyyears (school_year int PRIMARY KEY, name text, number int)")
            await self.upgrade()
            self.assertEqual(await self.conn.fetchval(
                "DELETE FROM public.argus_users WHERE username='fixture-import' RETURNING role",
            ), "admin")
            await self.upgrade()
            self.assertFalse(await self.conn.fetchval(
                "SELECT EXISTS(SELECT 1 FROM public.argus_users WHERE username='fixture-import')",
            ))

    async def test_restricted_owner_never_publishes_pool_or_reports_ready(self):
        role = "argus_restricted_" + uuid4().hex
        await self.conn.execute(f"CREATE ROLE {role}")
        try:
            # Disallow DDL but keep the historical table readable by the operator.
            await self.conn.execute(f"GRANT USAGE, CREATE ON SCHEMA public TO {role}; GRANT SELECT ON ALL TABLES IN SCHEMA public TO {role}")
            await self.conn.execute(f"SET ROLE {role}")
            class Candidate:
                terminated = False

                @asynccontextmanager
                async def acquire(candidate):
                    yield self.conn

                def terminate(candidate):
                    candidate.terminated = True

            candidate = Candidate()
            with (patch.object(database, "pool", None), patch.object(database, "_schema_failed", False),
                  patch.object(database, "_retry_at", 0), patch.object(database, "_init_lock", asyncio.Lock()),
                  patch.object(database.asyncpg, "create_pool", AsyncMock(return_value=candidate))):
                with self.assertLogs("backend.app.core.database", level="ERROR") as log:
                    self.assertIsNone(await database.init_db_pool())
                self.assertTrue(candidate.terminated)
                self.assertIn("42501", " ".join(log.output))
                self.assertEqual(await database.readiness(), (503, {
                    "status": "unavailable", "database": "connected", "schema": "not_ready",
                }))
        finally:
            await self.conn.execute(f"RESET ROLE; DROP OWNED BY {role}; DROP ROLE {role}")

    async def test_http_and_websocket_distinguish_partial_schema_from_access_denial(self):
        await self.upgrade()
        await self.conn.execute("ALTER TABLE public.argus_sessions DROP COLUMN public_id")

        class Pool:
            @asynccontextmanager
            async def acquire(candidate):
                yield self.conn

        app = FastAPI()
        app.include_router(router, prefix="/sessions")

        async def websocket_call(origin, action, cookie=None):
            events = []
            async def receive():
                return {"type": "websocket.connect"}
            async def send(message):
                events.append(message)
            ws = WebSocket({
                "type": "websocket", "scheme": "ws", "server": ("fixture", 80), "path": "/test",
                "headers": [(b"origin", origin.encode()), (b"cookie", f"argus_session={cookie or self.token}".encode())],
                "extensions": {"websocket.http.response": {}},
            }, receive, send)
            await action(ws)
            return events

        with patch.object(database, "pool", Pool()):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://fixture") as client:
                response = await client.get("/sessions", headers={"Authorization": f"Bearer {self.token}"})
                self.assertEqual(response.status_code, 503)
                self.assertNotIn("public_id", response.text)
            self.assertEqual((await database.readiness())[1]["schema"], "not_ready")
            failure = await websocket_call("http://fixture", live_access.access_socket)
            self.assertEqual(failure[0]["status"], 503)
            self.assertIn("detail", json.loads(failure[1]["body"]))
            origin = await websocket_call("https://fixture", live_access.access_socket)
            self.assertEqual(origin[0]["code"], 1008)
            await self.upgrade()
            missing_session = await websocket_call("http://fixture", live_access.access_socket, "missing")
            self.assertEqual(missing_session[0]["code"], 1008)
            await AdminService(self.conn).remember_session("admin-fixture", "admin")
            async def camera(ws):
                await live_access.run_protected_socket(ws, "admin-fixture", "tab_camera", AsyncMock())
            missing_permission = await websocket_call("http://fixture", camera, "admin-fixture")
            self.assertEqual(missing_permission[0]["code"], 1008)
            self.assertEqual((await database.readiness())[1]["schema"], "ready")
