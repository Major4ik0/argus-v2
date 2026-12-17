"""Linux, run from repository root with backend dependencies and Node 22."""
import asyncio
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import time
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app import tavern as t


def summary(samples):
    ordered = sorted(samples)
    return [len(samples)] + [round(ordered[int((len(samples)-1)*q)], 3)
                             for q in (.5, .95, .99, 1)] if samples else [0]


async def run(duration, seconds=120):
    assert seconds in (45, 75, 120)
    app = SimpleNamespace(state=SimpleNamespace())
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    children = []
    spawn = asyncio.create_subprocess_exec

    async def track(*args, **kwargs):
        child = await spawn(*args, **kwargs)
        children.append(child)
        return child

    with tempfile.TemporaryDirectory() as data, patch.dict(os.environ, ARGUS_TAVERN_DATA_DIR=data), \
            patch.object(t.gm, "settings", t.gm.Settings(tavern=t.gm.Tavern(rooms=100, matches=6))), \
            patch.object(t.gm, "directory", Path(data) / "manager"), \
            patch.object(t, "GAME_PORT", port), patch.object(asyncio, "create_subprocess_exec", track):
        # Exercise the historical six-match profile independently of production defaults.
        async with t.tavern_lifespan(app):
            state = app.state
            async with asyncio.timeout(30):
                while not state.tavern_ready:
                    await asyncio.sleep(.05)
            http = state.tavern
            proc = Path("/proc") / str(children[0].pid)
            latencies = {"action": [], "state": []}
            games = 0
            rejected = 0
            declines = {}
            identities = {}

            async def post(endpoint, **body):
                nonlocal rejected
                begin = time.monotonic()
                from uuid import uuid4
                uid = identities[body["token"]] if "token" in body else str(uuid4())
                response = await http.post("/api/"+endpoint, json=dict(body,playerId=uid),
                                           headers={"x-argus-player":uid})
                if endpoint in ("create","join") and response.is_success:
                    identities[response.json()["token"]] = uid
                elapsed = 1000*(time.monotonic()-begin)
                if endpoint == "action" and response.status_code == 400 and body["action"] in ("freeze", "closeTimewarp", "discover"):
                    # Distinguish rules rejections from transport failures.
                    key = body["action"]
                    declines[key] = declines.get(key, 0) + 1
                    rejected += 1
                    return None
                response.raise_for_status()
                if endpoint in latencies:
                    latencies[endpoint].append(elapsed)
                return response.json()

            async def listen(auth):
                async with state.tavern_events.stream("GET", "/api/events", params=auth, headers={"x-argus-player":identities[auth["token"]]}) as stream:
                    assert stream.status_code == 200
                    async for line in stream.aiter_lines():
                        if line.startswith("data: "):
                            json.loads(line[6:])
                raise RuntimeError("unexpected SSE EOF")

            async def create():
                nonlocal games
                players = []
                for i in range(6):
                    entry = await post("join" if i else "create", name=f"Fixture{i}", seconds=seconds,
                                       **({"code": players[0]["code"]} if i else {}))
                    auth = {key: entry[key] for key in ("code", "token")}
                    players.append(auth)
                    await post("action", **auth, action="hero",
                               args={"hero": entry["state"]["me"]["heroOffers"][0]})
                await post("action", **players[0], action="start")
                games += 1
                return players, [asyncio.create_task(listen(a)) for a in players]

            async def close(group):
                for task in group[1]:
                    task.cancel()
                await asyncio.gather(*group[1], return_exceptions=True)

            async def cycle(group, turn):
                players, tasks = group
                for task in tasks:
                    if task.done():
                        task.result()
                results = await asyncio.gather(*(post("state", **a) for a in players))
                if results[0]["state"]["phase"] == "finished":
                    await close(group)
                    await t.gm.sync("tavern", {"action":"close", "code":players[0]["code"]})
                    return await create()
                if turn % 2 == 0:
                    for idx in range(6):
                        i = (turn//2+idx) % 6
                        s = results[i]["state"]
                        if s["phase"] == "recruit" and s["me"]["health"] > 0:
                            me = s["me"]
                            if (me.get("timewarp") or {}).get("active"):
                                await post("action", **players[i], action="closeTimewarp")
                            elif me.get("discoveries") and me["discoveries"][0]:
                                await post("action", **players[i], action="discover",
                                           args={"uid": me["discoveries"][0][0]["uid"]})
                            elif not me.get("ready"):
                                await post("action", **players[i], action="freeze")
                            break
                return group

            def cpu():
                return sum(map(int, (proc/"stat").read_text().split()[13:15])) / os.sysconf("SC_CLK_TCK")

            groups = await asyncio.gather(*(create() for _ in range(6)))
            start = previous = time.monotonic()
            used = cpu()
            turn = 0
            try:
                while True:
                    begin = time.monotonic()
                    groups = await asyncio.gather(*(cycle(g, turn) for g in groups))
                    turn += 1
                    now = time.monotonic()
                    if now-previous >= 15 or now-start >= duration or turn == 1:
                        h = (await http.get("/_health")).raise_for_status().headers
                        assert len(children) == 1
                        current = cpu()
                        files = list((proc/"fd").iterdir())
                        metrics = dict(processes=len(children), sec=round(now-start, 3), games=games, rejected=rejected, declines=declines,
                                       cpu=round(100*(current-used)/(now-previous), 2),
                                       rss_kib=int((proc/"status").read_text().split("VmRSS:")[1].split()[0]),
                                       fd=len(files), sockets=sum(f.is_socket() for f in files))
                        for key in ("clients", "heap", "rooms", "commits", "commit-ms", "max-commit-ms"):
                            metrics[key] = float(h["x-"+key])
                        for key, values in latencies.items():
                            metrics[key] = summary(values)
                            values.clear()
                        if turn > 1 and games == 6:
                            assert metrics["clients"] == 36 and metrics["rooms"] == 6
                        if 15 <= now-start < seconds - 2:
                            assert metrics["action"][0] > 0
                        print(json.dumps(metrics), flush=True)
                        previous, used = now, current
                    if now-start >= duration:
                        break
                    await asyncio.sleep(max(0, 1-(time.monotonic()-begin)))
            finally:
                await asyncio.gather(*(close(g) for g in groups))
            await asyncio.sleep(1)
            assert (await http.get("/_health")).headers["x-clients"] == "0"
            await t.gm.sync("tavern", {"action":"purge"})
            await asyncio.sleep(5)
            h=(await http.get("/_health")).headers
            assert h["x-clients"] == h["x-rooms"] == "0"
            files=list((proc/"fd").iterdir())
            print("released",json.dumps(dict(fd=len(files),sockets=sum(f.is_socket() for f in files),
                  clients=0,rooms=0,rss_kib=int((proc/"status").read_text().split("VmRSS:")[1].split()[0]))),flush=True)
        assert len(children)==1 and children[0].returncode == 0 and not proc.exists()
        print("completed", turn, flush=True)


if __name__ == "__main__":
    asyncio.run(run(int(sys.argv[1]) if len(sys.argv)>1 else 3600,
                    int(sys.argv[2]) if len(sys.argv)>2 else 120))
