"""Linux standalone soak. Run from repository root with backend dependencies."""
import asyncio
import os
from pathlib import Path
import socket
import sys
import tempfile
import time
from types import SimpleNamespace
from unittest.mock import patch

from app import tavern as t


async def until(condition, timeout=15):
    async with asyncio.timeout(timeout):
        while not condition():
            await asyncio.sleep(.05)


async def run(duration):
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
            patch.object(t, "GAME_PORT", port), patch.object(asyncio, "create_subprocess_exec", track):
        async with t.tavern_lifespan(app):
            state = app.state
            await until(lambda: state.tavern_ready)
            http = state.tavern
            result = (await http.post("/api/create", json={"name": "Review"})).raise_for_status().json()
            auth = {key: result[key] for key in ("code", "token")}

            async def cycle():
                async with state.tavern_events.stream("GET", "/api/events", params=auth) as stream:
                    assert (await anext(stream.aiter_lines())).startswith("data: ")
                    assert (await http.post("/api/state", json=auth)).status_code == 200
                    assert (await http.get("/")).status_code == 200
                    await asyncio.sleep(.15)

            start = time.monotonic()
            report = count = 0
            proc = Path("/proc") / str(children[0].pid)
            while time.monotonic() - start < duration:
                await asyncio.gather(*(cycle() for _ in range(12)))
                count += 12
                assert len(children) == 1
                if time.monotonic() - start >= report:
                    rss = (proc / "status").read_text().split("VmRSS:")[1].splitlines()[0]
                    print(round(time.monotonic()-start, 1), count, rss, len(list((proc/"fd").iterdir())), flush=True)
                    report += 15
            await asyncio.sleep(1)
            assert (await http.get("/_health")).headers["x-clients"] == "0"
            print("completed", count)
        assert children[0].returncode == 0


if __name__ == "__main__":
    asyncio.run(run(int(sys.argv[1]) if len(sys.argv)>1 else 3600))
