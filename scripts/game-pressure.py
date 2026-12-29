"""Run only on the smoke script's disposable internal Docker network."""

import asyncio
from contextlib import AsyncExitStack
import json
import os
from statistics import mean
import sys
import time

import httpx
from app.tavern import ENTRY_PHRASE

HOST, GIB = sys.argv[1:]
assert HOST.startswith("argus-smoke-") and HOST.endswith("-app")
BASE = f"http://{HOST}:8000"
GAMES = "/api/v1/admin/games"
ROUTES = [
    "/api/v1/schedule/variants",
    "/api/v1/references/variants",
    "/api/v1/admin/settings",
    "/api/v1/notifications/",
    "/api/v1/admin/me/permissions?include_missed_errors=false",
]


def latency(values):
    values = sorted(values)
    return dict(
        n=len(values),
        **{
            f"p{q}": round(values[(len(values) - 1) * q // 100], 2)
            for q in (50, 95, 99, 100)
        },
    )


async def pressure(owner, users, players):
    calls = {route: [] for route in ROUTES}
    errors = []
    samples = []

    async def visit(i, client, step):
        route = ROUTES[(step + i) % len(ROUTES)]
        start = time.monotonic()
        try:
            response = await client.get(route)
            calls[route].append(1000 * (time.monotonic() - start))
            if response.status_code != 200:
                errors.append([route, response.status_code])
        except httpx.RequestError as exc:
            errors.append([route, type(exc).__name__])

    actions = 0

    async def turn(index, client, auth, step):
        nonlocal actions
        state = (await play(client, "state", **auth))["state"]
        me = state["me"]
        if (
            index % 6 == (step // 4) % min(len(players), 6)
            and step % 4 == 0
            and state["phase"] == "recruit"
            and me["health"] > 0
            and not me.get("ready")
        ):
            if (me.get("timewarp") or {}).get("active"):
                await play(client, "action", **auth, action="closeTimewarp")
            elif me.get("discoveries") and me["discoveries"][0]:
                await play(
                    client,
                    "action",
                    **auth,
                    action="discover",
                    args={"uid": me["discoveries"][0][0]["uid"]},
                )
            else:
                await play(client, "action", **auth, action="freeze")
            actions += 1

    # Warm all sessions and routes before each fixed-rate phase.
    for step in range(5):
        await asyncio.gather(*(visit(i, c, step) for i, c in enumerate(users)))
    assert not errors, errors[:3]
    for values in calls.values():
        values.clear()
    for step in range(60):
        begin = time.monotonic()
        tasks = [visit(i, c, step) for i, c in enumerate(users)]
        if players and step % 2 == 0:
            tasks.extend(turn(i, c, auth, step) for i, (c, auth) in enumerate(players))
        await asyncio.gather(*tasks)
        if step % 4 == 3:
            snapshot = (await owner.get(GAMES)).raise_for_status().json()
            metrics = snapshot["metrics"]
            assert metrics["limit"] == int(GIB) * 2**30 and metrics["cores"] == 2, (
                metrics
            )
            tavern = metrics["processes"].get("tavern", {})
            samples.append(
                dict(
                    cpu=metrics["cpu"],
                    memory=metrics["used"],
                    node_rss=tavern.get("rss"),
                    node_cpu=tavern.get("cpu"),
                    node_fd=tavern.get("fd"),
                    nodes=tavern.get("count", 0),
                    connections=snapshot["games"]["tavern"].get("connections"),
                )
            )
        await asyncio.sleep(max(0, begin + 0.5 - time.monotonic()))

    resources = {}
    for key in samples[0]:
        values = [sample[key] for sample in samples if sample[key] is not None]
        if values:
            resources[key] = [round(mean(values), 2), max(values)]
    print(
        json.dumps(
            dict(
                gib=int(GIB),
                users=len(users),
                players=len(players),
                actions=actions,
                ms=latency(sum(calls.values(), [])),
                routes={k: latency(v) for k, v in calls.items() if v},
                errors=len(errors),
                first_errors=errors[:3],
                avg_peak=resources,
            )
        ),
        flush=True,
    )
    assert not errors
    assert all(s["nodes"] == int(bool(players)) for s in samples)
    if players:
        assert actions > 0
        assert samples[-1]["connections"] == len(players)


async def play(client, endpoint, **payload):
    response = await client.post("/tavern/api/" + endpoint, json=payload)
    if response.status_code != 200:
        raise RuntimeError((endpoint, response.status_code))
    return response.json()


async def match(group):
    players = []
    for i, client in enumerate(group):
        data = await play(
            client,
            "join" if i else "create",
            name=f"Fixture{i}",
            seconds=120,
            **({"code": players[0][1]["code"]} if i else {}),
        )
        auth = {key: data[key] for key in ("code", "token")}
        await play(
            client,
            "action",
            **auth,
            action="hero",
            args={"hero": data["state"]["me"]["heroOffers"][0]},
        )
        players.append((client, auth))
    await play(group[0], "action", **players[0][1], action="start")
    return players


async def listen(stream):
    async for line in stream.aiter_lines():
        if line.startswith("data: "):
            assert "me" in json.loads(line[6:])
    raise RuntimeError("Unexpected SSE disconnect")


async def main():
    async with AsyncExitStack() as stack:

        async def session(token):
            return await stack.enter_async_context(
                httpx.AsyncClient(
                    base_url=BASE,
                    headers={"Origin": BASE},
                    trust_env=False,
                    timeout=15,
                    cookies={"argus_session": token},
                )
            )

        owner = await session("smoke-root-token")
        users = [await session(f"pressure-{i}") for i in range(30)]

        async def command(action):
            return (
                await owner.post(GAMES + "/tavern", json={"action": action})
            ).raise_for_status()

        async def wait(active):
            async with asyncio.timeout(35):
                while True:
                    data = (await owner.get(GAMES)).raise_for_status().json()
                    game = data["games"]["tavern"]
                    if active and game["status"] == "Работает":
                        return
                    if (
                        not active
                        and not game.get("pid")
                        and "tavern" not in data["metrics"].get("processes", {})
                    ):
                        return
                    await asyncio.sleep(0.5)

        snap = (await owner.get(GAMES)).raise_for_status().json()
        config = snap["settings"]
        if GIB == "2":
            config["guard"]["interval"] = 2
            config["alerts"]["repeat"] = 137
            (await owner.put(GAMES, json=config)).raise_for_status()
            assert (await command("test")).json()["delivered"]
            await command("disable")
        else:
            assert (
                config["alerts"]["repeat"] == 137 and config["guard"]["interval"] == 2
            )
            assert not config["tavern"]["enabled"] and not snap["games"]["tavern"].get(
                "pid"
            )
            assert config["revision"] == 4 and any(
                x["title"] == "Тест" for x in snap["history"]
            )
            assert (
                await owner.post(GAMES + "/tavern", json={"action": "restart"})
            ).status_code == 409
            print(
                "Replacement verified: revision, notifications, disabled service",
                flush=True,
            )
        await wait(False)
        for route in ROUTES:
            (await users[0].get(route)).raise_for_status()
        await pressure(owner, users, [])
        await command("enable")
        await wait(True)
        for client in users:
            (
                await client.post(
                    "/tavern/activate", json={"phrase": ENTRY_PHRASE.decode()}
                )
            ).raise_for_status()
        for i, client in enumerate(users):
            profile = (await client.get("/tavern/hub/profile")).raise_for_status().json()
            if not profile["nick"]:
                (await client.post("/tavern/hub/profile", json={
                    "action":"choose", "revision":0, "name":f"Bench{i:03}"
                })).raise_for_status()
        sizes = (
            (1, 2, 3, 4, 5, 6, 12, 18, 24, 30)
            if os.environ.get("ARGUS_GAME_SCALE") == "1"
            else (30,)
        )
        for size in sizes:
            players = sum(
                await asyncio.gather(
                    *(match(users[i : min(i + 6, size)]) for i in range(0, size, 6))
                ),
                [],
            )
            assert len(players) == size
            async with AsyncExitStack() as streams, asyncio.TaskGroup() as listeners:
                readers = []
                for client, auth in players:
                    stream = await streams.enter_async_context(
                        client.stream(
                            "GET", "/tavern/api/events", params=auth, timeout=45
                        )
                    )
                    assert stream.status_code == 200
                    readers.append(listeners.create_task(listen(stream)))
                await asyncio.sleep(3)
                await pressure(owner, users, players)
                if size == len(users):
                    await command("drain")
                    assert (await play(users[0], "state", **players[0][1]))["state"][
                        "phase"
                    ] == "recruit"
                    assert (
                        await users[0].post("/tavern/api/create", json={"name": "New"})
                    ).status_code == 400
                for reader in readers:
                    reader.cancel()
                await asyncio.gather(*readers, return_exceptions=True)
                await command("finish")
        await wait(False)


asyncio.run(main())
