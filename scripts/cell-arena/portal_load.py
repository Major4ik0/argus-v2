"""Authenticated Cell Arena acceptance load on the disposable smoke network."""

import asyncio
import json
import math
import statistics
import sys
import time
from contextlib import AsyncExitStack
from collections import Counter

import httpx
from websockets.asyncio.client import connect
from app.tavern import ENTRY_PHRASE

HOST, seconds = sys.argv[1:]
assert HOST.startswith("argus-smoke-") and HOST.endswith("-app")
BASE = "http://" + HOST + ":8000"
ARENA = "/tavern/cell-arena"
ROUTES = [
    "/api/v1/schedule/variants",
    "/api/v1/references/variants",
    "/api/v1/notifications/",
]


def percentiles(values):
    rows = sorted(values)
    return (
        {f"p{q}": round(rows[(len(rows) - 1) * q // 100], 2) for q in (50, 95, 99)}
        if rows
        else {}
    )


async def main():
    async with AsyncExitStack() as stack:

        async def session(token):
            return await stack.enter_async_context(
                httpx.AsyncClient(
                    base_url=BASE,
                    timeout=6,
                    trust_env=False,
                    cookies={"argus_session": token},
                )
            )

        owner = await session("smoke-root-token")
        users = [await session(f"pressure-{i}") for i in range(30)]
        for user in users:
            (
                await user.post(
                    "/tavern/activate", json={"phrase": ENTRY_PHRASE.decode()}
                )
            ).raise_for_status()
        errors = Counter()

        async def visit(i, user):
            route = ROUTES[i % len(ROUTES)]
            start = time.monotonic()
            try:
                (await user.get(route)).raise_for_status()
            except httpx.HTTPError as error:
                errors[type(error).__name__] += 1
            return (time.monotonic() - start) * 1000

        async def measure(period, stats):
            end = time.monotonic() + period
            n = 0
            while time.monotonic() < end:
                before = time.monotonic()
                stats.extend(
                    await asyncio.gather(
                        *(visit(i + n, u) for i, u in enumerate(users))
                    )
                )
                n += 1
                await asyncio.sleep(max(0, 1 - time.monotonic() + before))

        baseline = []
        await measure(30, baseline)
        metrics = []
        clients = []
        intervals = []
        network = Counter()
        end = time.monotonic() + int(seconds)

        async def sample():
            while time.monotonic() < end:
                snap = (
                    (await owner.get("/api/v1/admin/games"))
                    .raise_for_status()
                    .json()["metrics"]
                )
                proc = snap.get("processes", {}).get("arena", {})
                if proc.get("cpu") is not None:
                    metrics.append(
                        [proc["rss"], proc["cpu"], snap["limit"], snap["cores"]]
                    )
                await asyncio.sleep(5)

        async def participant(i, user, room):
            cookies = "; ".join(k + "=" + v for k, v in user.cookies.items())
            uri = BASE.replace("http://", "ws://") + ARENA + "/play/" + room
            async with connect(
                uri,
                origin=BASE,
                proxy=None,
                additional_headers={"Cookie": cookies},
                max_queue=4,
            ) as ws:
                await ws.send("")
                last = None
                while time.monotonic() < end:
                    raw = await asyncio.wait_for(ws.recv(), 4)
                    now = time.monotonic()
                    f = json.loads(raw)
                    assert "result" not in f and "members" not in f
                    if last is not None and i == 0:
                        intervals.append(1000 * (now - last))
                    last = now
                    network["bytes"] += len(raw.encode())
                    network["frames"] += 1
                    if f["tick"] >= f["end"]:
                        break
                    await ws.send(
                        json.dumps({"x": math.cos(now + i), "y": math.sin(now + i)})
                    )

        async def games():
            while time.monotonic() < end:
                room = (
                    (
                        await users[0].post(
                            ARENA + "/rooms", json={"name": "Приёмочная партия"}
                        )
                    )
                    .raise_for_status()
                    .json()["id"]
                )
                await asyncio.gather(
                    *(participant(i, u, room) for i, u in enumerate(users[:20]))
                )
                # Ended rooms expire before participants can join a new match.
                await asyncio.sleep(3.2)
                print(
                    json.dumps(
                        {
                            "phase": "match",
                            "remaining": round(end - time.monotonic()),
                            **network,
                        }
                    ),
                    flush=True,
                )

        await asyncio.gather(measure(int(seconds), clients), games(), sample())
        assert metrics and not errors, (metrics[:1], errors)
        before, after = percentiles(baseline), percentiles(clients)
        print(
            json.dumps(
                dict(
                    seconds=seconds,
                    synthetic_rtsp=True,
                    humans=20,
                    portal_sessions=30,
                    baseline_ms=before,
                    portal_ms=after,
                    p95_change_pct=round(100 * (after["p95"] / before["p95"] - 1), 2),
                    frame_ms=percentiles(intervals),
                    rss_peak=max(m[0] for m in metrics),
                    cpu_mean=statistics.mean(m[1] for m in metrics),
                    cgroup_memory=metrics[-1][2],
                    cgroup_cores=metrics[-1][3],
                    errors=dict(errors),
                    **network,
                )
            ),
            flush=True,
        )
        await asyncio.sleep(40)
        snap = (await owner.get("/api/v1/admin/games")).raise_for_status().json()
        assert "arena" not in snap["metrics"].get("processes", {})


asyncio.run(main())
