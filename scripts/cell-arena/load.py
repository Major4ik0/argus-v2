"""Measure standalone release binary over the private Unix socket."""

import asyncio
import json
import math
import os
import statistics
import sys
import tempfile
import time
from pathlib import Path

import httpx
import psutil
from websockets.asyncio.client import unix_connect
from websockets.exceptions import ConnectionClosed


async def run(binary, players, seconds):
    with tempfile.TemporaryDirectory() as root:
        path = Path(root) / "arena.sock"
        child = await asyncio.create_subprocess_exec(
            binary, env={"ARENA_SOCKET": str(path)}
        )
        try:
            for _ in range(100):
                if path.exists():
                    break
                await asyncio.sleep(0.02)
            async with httpx.AsyncClient(
                transport=httpx.AsyncHTTPTransport(uds=str(path)),
                base_url="http://arena",
            ) as client:
                room = (
                    await client.post(
                        "/rooms", json={"name": "Проверка", "private": False}
                    )
                ).json()["id"]
                proc = psutil.Process(child.pid)
                proc.cpu_percent()
                latencies = []
                counters = {"bytes": 0, "closed": 0, "connections": 0}
                peak = 0

                async def player(n):
                    nonlocal peak
                    row = await client.post(
                        "/ticket",
                        json={
                            "room": room,
                            "code": "",
                            "nickname": f"Игрок {n}",
                            "user": str(n),
                        },
                    )
                    async with unix_connect(
                        str(path), uri="ws://localhost/ws/" + row.json()["ticket"]
                    ) as ws:
                        previous = None
                        start = time.monotonic()
                        try:
                            while time.monotonic() - start < seconds:
                                frame = await asyncio.wait_for(ws.recv(), 2)
                                now = time.monotonic()
                                if previous:
                                    latencies.append((now - previous) * 1000)
                                else:
                                    counters["connections"] += 1
                                previous = now
                                counters["bytes"] += len(frame.encode())
                                if n == 0:
                                    peak = max(peak, proc.memory_info().rss)
                                await ws.send(
                                    json.dumps(
                                        {"x": math.cos(now + n), "y": math.sin(now + n)}
                                    )
                                )
                        except ConnectionClosed:
                            counters["closed"] += 1

                await asyncio.gather(*(player(i) for i in range(players)))
                ordered = sorted(latencies)
                print(
                    json.dumps(
                        dict(
                            players=players,
                            seconds=seconds,
                            **counters,
                            rss_mib=round(peak / 2**20, 2),
                            cpu_pct_two_cores=proc.cpu_percent() / 2,
                            frame_interval_ms=[
                                round(ordered[int(len(ordered) * p)], 2)
                                for p in (0.5, 0.95, 0.99)
                            ],
                        )
                    ),
                    flush=True,
                )
                assert counters["connections"] == min(players, 20)
        finally:
            child.terminate()
            await child.wait()


async def main():
    for players in (1, 5, 10, 20, 21):
        await run(sys.argv[1], players, int(sys.argv[2]))


asyncio.run(main())
