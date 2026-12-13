"""Run Playwright against real access endpoints and a disposable PostgreSQL DB."""
import asyncio
import os
from uuid import uuid4

import asyncpg
import uvicorn
from fastapi import FastAPI

from backend.app.api.v1.admin import router
from backend.app.api.v1.kiosk import router as kiosk_router
from backend.app.core import database
from backend.app.core.config import settings
from backend.app.services.admin_service import AdminService
from backend.app.services.pg_event_bus import PgEventBusListener


async def main():
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    owner = await asyncpg.connect(dsn)
    name = "argus_live_" + uuid4().hex
    await owner.execute(f'CREATE DATABASE "{name}"')
    server = None
    serving = None
    listener = None
    try:
        database.pool = await asyncpg.create_pool(dsn, database=name)
        async with database.pool.acquire() as conn:
            service = AdminService(conn)
            await service.init_tables_and_seed()
            await conn.execute("""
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
        app = FastAPI(version="2.2.6.7")
        app.include_router(router, prefix="/api/v1/admin")
        app.include_router(kiosk_router, prefix="/api/v1/kiosk")
        port = int(os.environ.get("ARGUS_LIVE_API_PORT", 18769))
        server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning"))
        serving = asyncio.create_task(server.serve())
        while not server.started:
            if serving.done():
                await serving
                raise RuntimeError("Fixture server did not start")
            await asyncio.sleep(.05)
        child = await asyncio.create_subprocess_exec(
            "node", "--test", "--test-reporter=tap", "tests/admin/live-access.test.mjs", cwd="frontend",
            env={**os.environ, "ARGUS_LIVE_BACKEND_ORIGIN": f"http://127.0.0.1:{port}"},
        )
        return await child.wait()
    finally:
        if serving and server:
            server.should_exit = True
            await serving
        if listener:
            await listener.stop()
        if database.pool:
            await database.pool.close()
        await owner.execute(f'DROP DATABASE "{name}"')
        await owner.close()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
