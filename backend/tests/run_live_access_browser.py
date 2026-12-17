"""Run Playwright against real access endpoints and a disposable PostgreSQL DB."""
import asyncio
import logging
import os
import sys
from tempfile import TemporaryDirectory
from pathlib import Path
from typing import Literal
from uuid import uuid4

import asyncpg
import uvicorn
from fastapi import FastAPI

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.api.v1.admin import router
from app.api.v1.kiosk import router as kiosk_router
from app.api.v1.logs import setup_log_broadcaster
from app.core import database
from app.core.config import settings
from app.services.admin_service import AdminService
from app.services.pg_event_bus import PgEventBusListener


async def main():
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    owner = await asyncpg.connect(dsn)
    name = "argus_live_" + uuid4().hex
    await owner.execute(f'CREATE DATABASE "{name}"')
    server = None
    serving = None
    listener = None
    clean_modules = None
    network = os.environ.get("ARGUS_TEST_NETWORK") == "1"
    modules = network or os.environ.get("ARGUS_TEST_MODULES") == "1"
    logs = os.environ.get("ARGUS_TEST_LOGS") == "1"
    try:
        database.pool = await asyncpg.create_pool(dsn, database=name)
        async with database.pool.acquire() as conn:
            if logs and await conn.fetchval("SHOW server_version_num") != "90623":
                raise RuntimeError("The system log regression requires PostgreSQL 9.6.23")
            service = AdminService(conn)
            await service.init_tables_and_seed()
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS public.kiosk_settings (key varchar(50) PRIMARY KEY, value text NOT NULL);
                INSERT INTO public.argus_roles (id, name, permissions)
                    VALUES ('role_000000000000000000000004', 'Live fixture',
                            '{"can_view_admin":true,"tab_monitoring":true,"tab_logs":true,"tab_camera":true,"tab_schedule":true,"can_edit_schedule":true}');
                INSERT INTO public.argus_users (username, role, permission_overrides)
                    VALUES ('live-owner','root','{}'),
                           ('live-target','role_000000000000000000000004','{}'),
                           ('live-other','role_000000000000000000000004','{}');
            """)
            for token, username in (("live-owner-fixture", "live-owner"),
                                    ("live-target-a-fixture", "live-target"),
                                    ("live-target-b-fixture", "live-target")):
                await service.remember_session(token, username)
            if logs:
                from app.services.audit_service import ensure_audit_table
                await ensure_audit_table(conn)
                await conn.execute("""
                    CREATE TABLE IF NOT EXISTS public.people
                        (mid int PRIMARY KEY, lastname text, firstname text, patronymic text);
                    INSERT INTO public.argus_users (username, role, permission_overrides)
                    VALUES ('review-owner','root','{}'), ('review-admin','admin','{}'),
                           ('review-user','user','{}');
                """)
                for name_suffix in ("owner", "admin", "user"):
                    await service.remember_session("review-" + name_suffix + "-fixture", "review-" + name_suffix)
        from urllib.parse import unquote, urlsplit
        uri = urlsplit(dsn)
        settings.DB_HOST = uri.hostname
        settings.DB_PORT = uri.port or 5432
        settings.DB_USER = unquote(uri.username)
        settings.DB_PASSWORD = unquote(uri.password)
        settings.DB_NAME = name
        listener = PgEventBusListener()
        listener.start()
        if not await listener.wait_ready():
            raise RuntimeError("LISTEN was not ready")
        from app.services.session_manager import session_maintenance
        from app.services.network_policy import NetworkMiddleware, network_maintenance

        from contextlib import asynccontextmanager

        from app.tavern import game_pool_lifespan
        from app.game_manager import router as games_router

        @asynccontextmanager
        async def lifespan(app):
            async with game_pool_lifespan(app), modules_lifespan():
                yield

        @asynccontextmanager
        async def modules_lifespan():
            if logs:
                setup_log_broadcaster(asyncio.get_running_loop())
            if network:
                async with session_maintenance(), network_maintenance():
                    yield
            else:
                async with session_maintenance():
                    yield

        app = FastAPI(version=(ROOT / "VERSION").read_text().strip(), lifespan=lifespan)
        if logs:
            from app import game_manager as gm
            from app.api.v1.notifications import router as notifications
            app.include_router(notifications, prefix="/api/v1/notifications")
            private = TemporaryDirectory()
            gm.directory = Path(private.name)
            gm.settings = gm.Settings()
            gm.history.clear()
            gm.confirmed.clear()

            @app.post("/api/fixture/revoke", status_code=204)
            async def demote():
                await database.pool.execute(
                    "UPDATE public.argus_users SET role='role_000000000000000000000004' WHERE username='review-owner'"
                )

            @app.post("/api/fixture/logs/{phase}", status_code=204)
            async def emit_log(phase: Literal["initial", "live", "rest", "restricted"]):
                gm.event("tavern", "Сбой")
                logging.getLogger("app.tavern").warning("game-private-fixture")
                logging.getLogger("argus.logs-fixture").warning("system-log-fixture-%s", phase)

        if modules:
            sys.path.insert(0, str(ROOT / "kafedra" / "backend"))
            from app.game_hub import router as hub_router
            from app.journal import journal_app
            from app.journal.main import cam
            from app.services.game_restrictions import ensure_game_restrictions
            from app.tavern import router as tavern_router
            from kafedra.integration.argus import attach, remember_argus_login
            from kafedra.db.session import engine

            def clean_modules():
                cam.stop_threads()
                engine.dispose()

            app.mount("/journal", journal_app)
            app.include_router(hub_router)
            app.include_router(tavern_router)
            attach(app)
            if network:
                app.add_middleware(NetworkMiddleware)
                @app.get("/display")
                async def display_fixture():
                    return {"ready": True}
            async with database.pool.acquire() as conn:
                await ensure_game_restrictions(conn)
                await conn.execute("""
                    UPDATE public.argus_users
                    SET permission_overrides = '{"can_view_journal":true,"can_view_kafedra":true}',
                        tavern_access = true WHERE username='live-target'
                """)
            for token in ("live-target-a-fixture", "live-target-b-fixture"):
                await asyncio.to_thread(remember_argus_login, token, "live-target")

        app.include_router(games_router)
        app.include_router(router, prefix="/api/v1/admin")
        app.include_router(kiosk_router, prefix="/api/v1/kiosk")
        port = int(os.environ.get("ARGUS_LIVE_API_PORT", 18769))
        server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning",
                                             proxy_headers=network, forwarded_allow_ips="127.0.0.1"))
        serving = asyncio.create_task(server.serve())
        while not server.started:
            if serving.done():
                await serving
                raise RuntimeError("Fixture server did not start")
            await asyncio.sleep(.05)
        if modules:
            from app.tavern import ENTRY_PHRASE
            env = {**os.environ, "ARGUS_TEST_GAME_PHRASE": ENTRY_PHRASE.decode()}
            test_file = "tests/admin/network-live.test.mjs" if network else "tests/admin/sessions-live.test.mjs"
        elif logs:
            env = os.environ
            test_file = "tests/admin/logs-live.test.mjs"
        else:
            env = os.environ
            test_file = "tests/admin/live-access.test.mjs"
        child = await asyncio.create_subprocess_exec(
            "node", "--test", "--test-reporter=tap", test_file, cwd="frontend",
            env={**env, "ARGUS_LIVE_BACKEND_ORIGIN": f"http://127.0.0.1:{port}"},
        )
        return await child.wait()
    finally:
        if serving and server:
            server.should_exit = True
            await serving
            if logs:
                gm.close_audit()
                private.cleanup()
        if listener:
            await listener.stop()
        if database.pool:
            await database.pool.close()
        if clean_modules:
            clean_modules()
        try:
            # Prevent a module's worker from reconnecting while the disposable DB is dropped.
            await owner.execute(f'ALTER DATABASE "{name}" ALLOW_CONNECTIONS false')
            for attempt in range(10):
                await owner.fetch(
                    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1", name,
                )
                try:
                    await owner.execute(f'DROP DATABASE "{name}"')
                    break
                except asyncpg.ObjectInUseError:
                    if attempt == 9:
                        raise
                    await asyncio.sleep(.2)
        finally:
            await owner.close()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
