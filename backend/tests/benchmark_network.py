"""Network policy load on a disposable PostgreSQL, using real HTTP and WebSocket."""
import asyncio
import json
import os
import subprocess
import sys
import time
from contextlib import AsyncExitStack
from uuid import uuid4

import httpx
import uvicorn
from fastapi import FastAPI, WebSocket
from websockets.asyncio.client import connect

from backend.app.core import database
from backend.app.services.game_restrictions import ensure_game_restrictions
from backend.app.services.network_policy import NetworkMiddleware, refresh
from backend.tests.benchmark_sessions import open_database, process_metrics

PORT = 18774
ORIGIN = f"http://127.0.0.1:{PORT}"


async def serve():
    import asyncpg

    database.pool = await asyncpg.create_pool(os.environ["ARGUS_BENCH_DATABASE_URL"], min_size=1, max_size=4)
    app = FastAPI()
    app.add_middleware(NetworkMiddleware)

    @app.get("/sample")
    async def sample():
        return {"ok": True}

    @app.post("/refresh-fixture")
    async def sync_rules():
        await refresh()
        return {"ok": True}

    @app.websocket("/socket")
    async def socket(ws: WebSocket):
        await ws.accept()
        await ws.receive()

    try:
        await refresh()
        await uvicorn.Server(uvicorn.Config(
            app, host="127.0.0.1", port=PORT, log_level="warning",
            proxy_headers=True, forwarded_allow_ips="127.0.0.1",
        )).serve()
    finally:
        await database.pool.close()


async def collect_pg(conn):
    await conn.execute("SELECT pg_stat_clear_snapshot()")
    return await conn.fetchrow("""
        SELECT xact_commit, blks_hit, blks_read, tup_returned FROM pg_stat_database
        WHERE datname=current_database()
    """)


async def measure(client, conn, pid, rules, repeat):
    before = await collect_pg(conn)
    cpu_start, rss_before = process_metrics(pid)
    start = time.monotonic()
    latencies = []
    headers = {"X-Forwarded-For": "203.0.113.200"}
    async with AsyncExitStack() as stack:
        for index in range(0, 1000, 100):
            await asyncio.gather(*(stack.enter_async_context(connect(
                ORIGIN.replace("http:", "ws:") + "/socket", additional_headers=headers, open_timeout=10,
            )) for _ in range(index, index + 100)))
        opened = time.monotonic()
        await client.post("/refresh-fixture", headers=headers)
        for _ in range(10):
            responses = await asyncio.gather(*(client.get("/sample", headers=headers) for _ in range(25)))
            assert all(response.status_code == 200 for response in responses)
            latencies.extend(response.elapsed.total_seconds() * 1000 for response in responses)
        if rules:
            blocked = await client.get("/sample", headers={"X-Forwarded-For": "198.18.0.0"})
            assert blocked.status_code == 401, blocked.text
        cpu_end, rss_after = process_metrics(pid)
        await asyncio.sleep(.8)
        after = await collect_pg(conn)
    print(json.dumps({
        "rules": rules, "repeat": repeat, "connections": 1000,
        "ws_open_s": round(opened - start, 3),
        "app_cpu_ms": round((cpu_end - cpu_start) * 1000, 2),
        "rss_mib": round(rss_after / 2**20, 2), "rss_delta_mib": round((rss_after-rss_before) / 2**20, 2),
        "http_p95_ms": round(sorted(latencies)[int(len(latencies) * .95)], 2),
        "postgres": {key: after[key] - before[key] for key in before.keys()},
    }), flush=True)


async def main():
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    name = "argus_policy_bench_" + uuid4().hex
    async with open_database(dsn) as owner:
        await owner.execute(f'CREATE DATABASE "{name}"')
        try:
            async with open_database(dsn, database=name) as conn:
                await ensure_game_restrictions(conn)
                for rules in (0, 100, 1000, 5000):
                    await conn.execute("TRUNCATE public.argus_game_restrictions")
                    await conn.execute("""
                        INSERT INTO public.argus_game_restrictions
                            (kind, target, ip_from, ip_to, network_scope, reason, starts_at)
                        SELECT 'ip', address::text, address, address, 'all', 'fixture', now()
                        FROM (
                            SELECT CASE WHEN i % 2 = 0 THEN '198.18.0.0'::inet + 2::bigint * i
                                        ELSE '2001:db8::'::inet + 2::bigint * i END AS address
                            FROM generate_series(0, $1::integer - 1) i
                        ) ranges
                    """, rules)
                    server = subprocess.Popen(
                        [sys.executable, "-m", "backend.tests.benchmark_network", "serve"],
                        env={**os.environ, "ARGUS_BENCH_DATABASE_URL": dsn.rsplit("/", 1)[0] + "/" + name},
                    )
                    try:
                        async with httpx.AsyncClient(base_url=ORIGIN, trust_env=False, timeout=15) as client:
                            for _ in range(100):
                                try:
                                    (await client.get("/sample")).raise_for_status()
                                    break
                                except httpx.ConnectError:
                                    await asyncio.sleep(.05)
                            for repeat in range(1, 4):
                                await measure(client, conn, server.pid, rules, repeat)
                    finally:
                        server.terminate()
                        server.wait(timeout=10)
        finally:
            await owner.execute(f'DROP DATABASE "{name}" WITH (FORCE)')


if __name__ == "__main__":
    asyncio.run(serve() if sys.argv[1:] == ["serve"] else main())
