"""Loopback HTTP benchmark against a dedicated temporary PostgreSQL database."""
import asyncio
import json
import math
import os
import sys
import time
from uuid import uuid4

import asyncpg
import httpx
import uvicorn
from fastapi import FastAPI

from backend.app.api.v1.admin import router
from backend.app.core import database
from backend.app.services.admin_service import AdminService


def summary(samples):
    ordered = sorted(samples)
    return {
        label: round(ordered[math.ceil(quantile * len(ordered)) - 1], 2)
        for label, quantile in (("p50", .50), ("p95", .95))
    }


async def measure(client, path, tokens, *, params=None):
    async def request(token):
        started = time.perf_counter()
        response = await client.get(path, params=params, headers={"Authorization": f"Bearer {token}"})
        elapsed = (time.perf_counter() - started) * 1000
        response.raise_for_status()
        return elapsed, len(response.content)

    await asyncio.gather(*(request(token) for token in tokens))
    samples = []
    for _ in range(24 // len(tokens)):
        samples.extend(await asyncio.gather(*(request(token) for token in tokens)))
    return {**summary([time_ms for time_ms, _ in samples]), "bytes": max(size for _, size in samples)}


async def main():
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    old_frontend = sys.argv[1]
    name = "argus_benchmark_" + uuid4().hex
    owner = await asyncpg.connect(dsn)
    await owner.execute(f'CREATE DATABASE "{name}"')
    server = None
    serving = None
    try:
        database.pool = await asyncpg.create_pool(dsn, database=name, min_size=4, max_size=10)
        async with database.pool.acquire() as conn:
            await AdminService(conn).init_tables_and_seed()

        app = FastAPI(version="2.2.6.6")
        app.include_router(router, prefix="/api/v1/admin")
        port = 18765
        server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning", access_log=False))
        serving = asyncio.create_task(server.serve())
        origin = f"http://127.0.0.1:{port}"
        while not server.started:
            if serving.done():
                await serving
                raise RuntimeError("benchmark server did not start")
            await asyncio.sleep(.05)

        async with httpx.AsyncClient(base_url=origin + "/api/v1/admin/", trust_env=False, timeout=15) as client:
            for count in (30, 500, 5000, 10000):
                async with database.pool.acquire() as conn:
                    async with conn.transaction():
                        await conn.execute("TRUNCATE public.argus_sessions, public.argus_users RESTART IDENTITY")
                        await conn.execute("""
                            INSERT INTO public.argus_users (username, full_name, role, is_active, last_login_at)
                            SELECT 'bench-' || lpad(i::text, 5, '0'),
                                   CASE WHEN i = $1 THEN 'Бенч% Целевой профиль' ELSE 'Тестовый пользователь ' || i END,
                                   CASE WHEN i <= 4 THEN 'root' ELSE 'user' END,
                                   i <= 4 OR i % 7 <> 0, NOW()
                            FROM generate_series(1, $1::integer) AS i
                        """, count)
                        for i in range(1, 5):
                            await AdminService(conn).remember_session(f"bench-session-{i}", f"bench-{i:05d}")
                        await conn.execute("ANALYZE public.argus_users")

                token = ("bench-session-1",)
                group = tuple(f"bench-session-{i}" for i in range(1, 5))
                search = {"q": "бЕНЧ%", "limit": 25}
                measured = {
                    "old_list": await measure(client, "users", token),
                    "page": await measure(client, "users/page", token),
                    "search": await measure(client, "users/page", token, params=search),
                    "old_4_admins": await measure(client, "users", group),
                    "page_4_admins": await measure(client, "users/page", group),
                    "search_4_admins": await measure(client, "users/page", group, params=search),
                }
                print(json.dumps({"count": count, "http": measured}), flush=True)
                browser = await asyncio.create_subprocess_exec(
                    "node", "tests/admin/user-manager-performance.mjs", old_frontend, origin, str(count),
                    cwd="frontend",
                )
                if await browser.wait():
                    raise RuntimeError("browser benchmark failed")
    finally:
        if serving and server:
            server.should_exit = True
            await serving
        if database.pool:
            await database.pool.close()
        await owner.execute(f'DROP DATABASE "{name}"')
        await owner.close()


if __name__ == "__main__":
    asyncio.run(main())
