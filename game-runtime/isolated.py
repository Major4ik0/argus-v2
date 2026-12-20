"""Run one game in a networkless container. Only local Unix sockets face the portal."""
import asyncio
import json
import os
import re
import signal
import sqlite3
import sys
from contextlib import closing, suppress
from pathlib import Path

GAME = sys.argv[1]
PORT = {"tavern": 3210, "cs": 8779}[GAME]
IPC = Path("/ipc")
DATA = Path("/data")
lock = asyncio.Lock()


async def pump(reader, writer):
    while chunk := await reader.read(65536):
        writer.write(chunk)
        await writer.drain()
    if writer.can_write_eof():
        writer.write_eof()


async def proxy(reader, writer):
    upstream = None
    tasks = []
    try:
        source, upstream = await asyncio.open_connection("127.0.0.1", PORT)
        tasks = [asyncio.create_task(pump(reader, upstream)), asyncio.create_task(pump(source, writer))]
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    except OSError:
        pass
    finally:
        for task in tasks:
            task.cancel()
        writer.close()
        if upstream:
            upstream.close()
        await asyncio.gather(*tasks, return_exceptions=True)


def process_stats():
    rows = []
    for path in Path("/proc").glob("[0-9]*/stat"):
        try:
            raw = path.read_text()
            if raw.split("(", 1)[1].rsplit(")", 1)[0] not in ("node", "bun"):
                continue
            fields = raw.rsplit(")", 1)[1].split()
            rows.append([
                int(path.parent.name) != int(fields[2]),
                int(fields[21]) * os.sysconf("SC_PAGE_SIZE"),
                int(fields[11]) + int(fields[12]),
                len(list((path.parent / "fd").iterdir())),
            ])
        except (OSError, ValueError, IndexError):
            continue
    return rows


def snapshot():
    if GAME == "cs":
        if not (DATA / "stats.sqlite").is_file():
            return []
        with closing(sqlite3.connect("file:/data/stats.sqlite?mode=ro", uri=True, timeout=1)) as db:
            return db.execute("""SELECT account,1000+sum(delta),count(*),sum(outcome=1)
                                 FROM results GROUP BY account""").fetchall()
    path = DATA / "leaderboard/leaderboard.json"
    if not path.is_file():
        return []
    return [[p["id"], p["rating"], p["games"], p["wins"]]
            for p in json.loads(path.read_bytes())["players"]]


async def serve(reader, writer):
    try:
        line = await asyncio.wait_for(reader.readline(), 4)
        if line in (b"ratings\n", b"metrics\n"):
            rows = await asyncio.to_thread(snapshot if line == b"ratings\n" else process_stats)
            writer.write(json.dumps(rows).encode())
            await writer.drain()
            return
        if not re.fullmatch(rb"[0-9a-f]{64} [0-9]{1,10}\n", line):
            return
        key, ttl = line.decode().split()
        # A single open control connection owns the child. Disconnect drains the process group.
        async with asyncio.timeout(8):
            await lock.acquire()
        try:
            await run_game(reader, writer, key, ttl)
        finally:
            lock.release()
    except (OSError, ValueError, sqlite3.Error):
        pass
    finally:
        writer.close()


async def run_game(reader, writer, key, ttl):
    env = {"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": "/tmp", "TZ": "Europe/Moscow"}
    if GAME == "cs":
        args = ["bun", "server.ts"]
        env.update(CS_PROXY_KEY=key, CS_DB="/data/stats.sqlite")
    else:
        args = ["node", "server.js"]
        env.update(PORT=str(PORT), TAVERN_ARGUS_PROXY_KEY=key, TAVERN_RESTORE_TTL=ttl,
                   TAVERN_PROFILE_DIR="/data/profile", TAVERN_ROOM_DIR="/data/rooms",
                   TAVERN_EDITOR_DIR="/data/editor", TAVERN_DATA_DIR="/data/leaderboard",
                   TAVERN_OPEN_BROWSER="0")
    child = await asyncio.create_subprocess_exec(*args, env=env, start_new_session=True)
    disconnected = asyncio.create_task(reader.read(1))
    exited = asyncio.create_task(child.wait())
    try:
        writer.write(b"ok\n")
        await writer.drain()
        await asyncio.wait((disconnected, exited), return_when=asyncio.FIRST_COMPLETED)
    finally:
        disconnected.cancel()
        with suppress(ProcessLookupError):
            os.killpg(child.pid, signal.SIGTERM)
        await asyncio.wait([exited], timeout=4)
        with suppress(ProcessLookupError):
            os.killpg(child.pid, signal.SIGKILL)
        await asyncio.gather(exited, disconnected, return_exceptions=True)


async def main():
    os.umask(0o007)
    stop = asyncio.Event()
    asyncio.get_running_loop().add_signal_handler(signal.SIGTERM, stop.set)
    async with (
        await asyncio.start_unix_server(serve, IPC / "control", limit=256) as control,
        await asyncio.start_unix_server(proxy, IPC / "http") as http,
    ):
        await stop.wait()


if __name__ == "__main__":
    asyncio.run(main())
