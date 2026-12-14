"""Measure live ARGUS WebSockets and session API on disposable PostgreSQL."""
import asyncio
import json
import os
import resource
import subprocess
import sys
import time
from contextlib import AsyncExitStack, asynccontextmanager
from uuid import uuid4

import asyncpg
import httpx
import uvicorn
from fastapi import FastAPI
from websockets.asyncio.client import connect

from backend.app.api.v1.admin import router as admin_router
from backend.app.api.v1.schedule import router as schedule_router
from backend.app.core import database
from backend.app.services.admin_service import AdminService, token_digest
from backend.app.services.session_manager import session_maintenance

PORT = 18773
ORIGIN = f"http://127.0.0.1:{PORT}"
HEARTBEAT = '{"type":"presence","module":"schedule","active":true}'


async def serve():
    database.pool = await asyncpg.create_pool(os.environ["ARGUS_BENCH_DATABASE_URL"], min_size=2, max_size=15)
    app = FastAPI(lifespan=lambda _: session_maintenance())
    app.include_router(admin_router, prefix="/admin")
    app.include_router(schedule_router, prefix="/schedule")
    try:
        config = uvicorn.Config(
            app, host="127.0.0.1", port=PORT, log_level="warning",
            proxy_headers=False, ws_per_message_deflate=False,
        )
        await uvicorn.Server(config).serve()
    finally:
        await database.pool.close()


def process_metrics(pid):
    with open(f"/proc/{pid}/stat", encoding="utf-8") as file:
        fields = file.read().rsplit(")", 1)[1].split()
    return (int(fields[11]) + int(fields[12])) / os.sysconf("SC_CLK_TCK"), int(fields[21]) * os.sysconf("SC_PAGESIZE")


async def database_metrics(conn):
    await conn.execute("SELECT pg_stat_clear_snapshot()")
    return await conn.fetchrow("""
        SELECT d.xact_commit, d.blks_read, d.blks_hit, t.n_tup_upd
        FROM pg_stat_database d CROSS JOIN pg_stat_user_tables t
        WHERE d.datname = current_database() AND t.relname = 'argus_sessions'
    """)


async def measure(client, conn, pid, count):
    before = await database_metrics(conn)
    cpu_before, _ = process_metrics(pid)
    start = time.monotonic()
    traffic = 0
    latencies = []
    list_latencies = []
    headers = {"Authorization": "Bearer benchmark-root"}

    async def open_tab(stack, index):
        socket = await stack.enter_async_context(connect(
            ORIGIN.replace("http:", "ws:") + "/admin/ws/access",
            origin=ORIGIN, additional_headers={"Cookie": f"argus_session=fixture-{index}"},
            open_timeout=10,
        ))
        message = await socket.recv()
        await socket.send(HEARTBEAT)
        return socket, len(message) + len(HEARTBEAT)

    async with AsyncExitStack() as stack:
        sockets = []
        # Bound concurrent handshakes while retaining all established connections.
        for first in range(0, count, 50):
            opened = await asyncio.gather(*(open_tab(stack, i) for i in range(first, min(first + 50, count))))
            sockets.extend(socket for socket, _ in opened)
            traffic += sum(size for _, size in opened)
        opened_at = time.monotonic()
        await asyncio.sleep(.2)
        next_heartbeat = opened_at + 30
        for iteration in range(35):
            if time.monotonic() >= next_heartbeat:
                await asyncio.gather(*(socket.send(HEARTBEAT) for socket in sockets))
                traffic += count * len(HEARTBEAT)
                next_heartbeat += 30
            lap = time.monotonic()
            listing, monitor, schedule = await asyncio.gather(
                client.get("/admin/sessions?size=25&state=online", headers=headers),
                client.get("/admin/resource-status", headers=headers),
                client.get("/schedule/calendar?month=2026-12&teachers=1"),
            )
            for response in (listing, monitor, schedule):
                response.raise_for_status()
                traffic += len(response.content)
            assert listing.json()["totals"]["online_tabs"] == count, listing.json()["totals"]
            assert schedule.json(), "Synthetic schedule must reach the database"
            list_latencies.append(listing.elapsed.total_seconds() * 1000)
            latencies.append((time.monotonic() - lap) * 1000)
            await asyncio.sleep(max(0, opened_at + iteration + 1 - time.monotonic()))
        cpu_after, rss = process_metrics(pid)
        after = await database_metrics(conn)

    print(json.dumps({
        "connections": count, "accounts": 10001, "connect_seconds": round(opened_at - start, 2),
        "app_cpu_percent_of_one_core": round(100 * (cpu_after - cpu_before) / (time.monotonic() - start), 2),
        "app_rss_mib": round(rss / 2**20, 2), "payload_bytes": traffic,
        "session_api_p95_ms": round(sorted(list_latencies)[int(len(list_latencies) * .95)], 2),
        "mixed_request_p95_ms": round(sorted(latencies)[int(len(latencies) * .95)], 2),
        "postgres": {key: after[key] - before[key] for key in before.keys()},
    }), flush=True)


@asynccontextmanager
async def open_database(dsn, **kwargs):
    connection = await asyncpg.connect(dsn, **kwargs)
    try:
        yield connection
    finally:
        await connection.close()


async def main():
    soft_limit, hard_limit = resource.getrlimit(resource.RLIMIT_NOFILE)
    if soft_limit < 4096:
        resource.setrlimit(resource.RLIMIT_NOFILE, (min(4096, hard_limit), hard_limit))
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    name = "argus_session_bench_" + uuid4().hex
    async with open_database(dsn) as owner:
        await owner.execute(f'CREATE DATABASE "{name}"')
        try:
            async with open_database(dsn, database=name) as conn:
                await AdminService(conn).init_tables_and_seed()
                await conn.execute("""
                    INSERT INTO public.argus_users (username, full_name, role)
                    SELECT 'subject-' || i, 'Сотрудник ' || i, 'user' FROM generate_series(0, 9999) i;
                    INSERT INTO public.argus_users (username, full_name, role)
                    VALUES ('benchmark-root', 'Администратор стенда', 'root');
                    CREATE TABLE public.nnz_schedule_variants (sh_var_id int, sh_var_name text, s_year_id int);
                    CREATE TABLE public.argus_variant_calendar (variant_id int, week_start date, week_end date);
                    CREATE TABLE public.nnz_schedule (
                        sheid int, sh_var_id int, teacher_mid int[], rid int[], gid int, day_of_week int,
                        period int, cid int, idcathedra int, lesson_num int, pair_type_id int
                    );
                    CREATE TABLE public.people (mid int, lastname text, firstname text, patronymic text);
                    CREATE TABLE public.rooms (rid int, short_name text);
                    CREATE TABLE public.groupname (gid int, name text, idfaculty int);
                    CREATE TABLE public.fuculty (idfaculty int, "shortName" text, faculty text, color text);
                    CREATE TABLE public.faculty_colors (idfaculty int, color text);
                    CREATE TABLE public.courses (cid int, alias text, title text);
                    CREATE TABLE public.eventtools (typeid int, alias text);
                    CREATE TABLE public.periods (lid int, name text, short_time text);

                    INSERT INTO public.nnz_schedule_variants VALUES (1, 'Учебная неделя (07.12.2026)', 1);
                    INSERT INTO public.people VALUES (1, 'Петров', 'Иван', 'Сергеевич');
                    INSERT INTO public.rooms VALUES (1, 'А-101');
                    INSERT INTO public.courses VALUES (1, 'Физика', 'Физика');
                    INSERT INTO public.periods VALUES (1, '1-2', '1');
                    INSERT INTO public.groupname SELECT i, 'Группа ' || i, 1 FROM generate_series(1, 200) i;
                    INSERT INTO public.nnz_schedule
                        SELECT i, 1, ARRAY[1], ARRAY[1], i % 200 + 1, i % 5 + 1, 1, 1, 1, 1, 1
                        FROM generate_series(1, 50) i;
                """)
                await conn.execute("""
                    INSERT INTO public.argus_sessions (token_hash, username, expires_at)
                    SELECT digest, 'subject-' || (ordinal - 1), now() + interval '1 hour'
                    FROM unnest($1::varchar[]) WITH ORDINALITY AS tokens(digest, ordinal);
                """, [token_digest(f"fixture-{index}") for index in range(10_000)])
                await conn.execute("ANALYZE")
                await AdminService(conn).remember_session("benchmark-root", "benchmark-root")
                server = subprocess.Popen(
                    [sys.executable, "-m", "backend.tests.benchmark_sessions", "serve"],
                    env={**os.environ, "ARGUS_BENCH_DATABASE_URL": dsn.rsplit("/", 1)[0] + "/" + name},
                )
                try:
                    async with httpx.AsyncClient(base_url=ORIGIN, trust_env=False, timeout=15) as client:
                        for _ in range(100):
                            try:
                                await client.get("/openapi.json")
                                break
                            except httpx.ConnectError:
                                await asyncio.sleep(.1)
                        for count in (100, 500, 1000):
                            await measure(client, conn, server.pid, count)
                            await asyncio.sleep(.25)
                finally:
                    server.terminate()
                    server.wait(timeout=10)
        finally:
            await owner.execute(f'DROP DATABASE "{name}"')


if __name__ == "__main__":
    asyncio.run(serve() if sys.argv[1:] == ["serve"] else main())
