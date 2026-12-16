"""Run on Linux with Node >=18 and PYTHONPATH=backend."""
import asyncio
import os
from pathlib import Path
import signal
import socket
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import httpx
from app import tavern as t


class Recovery(unittest.IsolatedAsyncioTestCase):
    async def wait_ready(self, generation):
        async with asyncio.timeout(18):
            while len(self.children) < generation or not self.app.state.tavern_ready:
                await asyncio.sleep(.05)
        self.assertEqual(len(self.children), generation)

    async def asyncSetUp(self):
        self.app = SimpleNamespace(state=SimpleNamespace())
        self.children = []
        spawn = asyncio.create_subprocess_exec

        async def track(*args, **kwargs):
            child = await spawn(*args, **kwargs)
            self.children.append(child)
            return child

        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        self.data = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.dict(os.environ, ARGUS_TAVERN_DATA_DIR=str(self.data)))
        self.enterContext(patch.object(t, "GAME_PORT", port))
        self.enterContext(patch.object(t, "PROBE_INTERVAL", .25))
        self.enterContext(patch.object(t, "PROBE_TIMEOUT", .4))
        self.enterContext(patch.object(asyncio, "create_subprocess_exec", track))
        await self.enterAsyncContext(t.tavern_lifespan(self.app))
        await self.wait_ready(1)
        self.http = self.app.state.tavern

    async def post(self, endpoint, **data):
        response = await self.http.post("/api/"+endpoint, json=data)
        self.assertEqual(response.status_code, 200, response.text[:100])
        return response.json()

    async def test_crash_and_freeze(self):
        async with httpx.AsyncClient(base_url=self.http.base_url, trust_env=False) as anon:
            self.assertEqual((await anon.get("/_health")).status_code, 404)
            self.assertEqual((await anon.get("/api/info")).status_code, 404)
        result = await self.post("create", name="Review")
        auth = {k: result[k] for k in ("code", "token")}
        hero = result["state"]["me"]["heroOffers"][0]
        await self.post("action", **auth, action="hero", args={"hero": hero})
        await self.post("action", **auth, action="start")
        before = (await self.post("state", **auth))["state"]
        self.assertEqual(before["phase"], "recruit")
        for generation, sig in enumerate((signal.SIGKILL, signal.SIGSTOP), 2):
            async with self.app.state.tavern_events.stream("GET", "/api/events", params=auth) as stream:
                lines = stream.aiter_lines()
                self.assertTrue((await anext(lines)).startswith("data: "))
                old = self.children[-1]
                old.send_signal(sig)
                await self.wait_ready(generation)
                self.assertEqual(old.returncode, -signal.SIGKILL)
                with self.assertRaises((httpx.RequestError, StopAsyncIteration)):
                    async with asyncio.timeout(2):
                        while True:
                            await anext(lines)
            after = (await self.post("state", **auth))["state"]
            for key in ("code", "round", "phase", "deadline", "me"):
                self.assertEqual(before[key], after[key])
        async with self.http.stream("GET", "/api/events", params=auth) as stream:
            self.assertTrue((await anext(stream.aiter_lines())).startswith("data: "))

    async def test_rate_limit_and_leave(self):
        result = await self.post("create", name="Review")
        await self.post("leave", code=result["code"], token=result["token"])
        self.assertFalse(list((self.data/"rooms").glob("*.json")))
        with patch.object(t, "MAX_STARTS", 1), patch.object(t, "START_WINDOW", 4):
            self.children[0].kill()
            await asyncio.sleep(2)
            self.assertEqual(len(self.children), 1)
            self.assertFalse(self.app.state.tavern_ready)
            await self.wait_ready(2)

    async def test_proxy_disconnect_and_retry(self):
        result = await self.post("create", name="Review")
        query = f"code={result['code']}&token={result['token']}".encode()
        scope = {"type": "http", "method": "GET", "path": "/tavern/api/events",
                 "headers": [], "app": self.app, "query_string": query,
                 "asgi": {"spec_version": "2.4"}}
        request = t.Request(scope)
        with self.assertRaises(t.HTTPException) as denied:
            await t.game(request, "api/events")
        self.assertEqual(denied.exception.status_code, 404)
        with patch.object(t, "require_tavern_access", return_value="user"), \
                patch.object(t, "active_account", return_value={"username": "review", "session_id": "1"}):
            with patch.object(self.app.state, "tavern_ready", False):
                retry = await t.game(request, "api/events")
                self.assertEqual(retry.media_type, "text/event-stream")
                self.assertIn(b"retry:", retry.body)
            for disconnect in ("http.response.start", "http.response.body"):
                response = await t.game(request, "api/events")

                async def send(message):
                    if message["type"] == disconnect:
                        raise asyncio.CancelledError

                async def receive():
                    await asyncio.Event().wait()

                with self.assertRaises(asyncio.CancelledError):
                    await response(scope, receive, send)
                self.assertTrue(response.upstream.is_closed)
            async with asyncio.timeout(3):
                while (await self.http.get("/_health")).headers["x-clients"] != "0":
                    await asyncio.sleep(.05)

    async def test_full_event_pool(self):
        from contextlib import AsyncExitStack
        result = await self.post("create", name="Review")
        auth = {k: result[k] for k in ("code", "token")}
        async with AsyncExitStack() as stack:
            for _ in range(100):
                stream = await stack.enter_async_context(
                    self.app.state.tavern_events.stream("GET", "/api/events", params=auth))
                self.assertEqual(stream.status_code, 200)
            self.assertEqual((await self.http.get("/_health")).headers["x-clients"], "100")
            self.assertEqual((await self.http.get("/")).status_code, 200)
            await self.post("state", **auth)
            self.assertEqual(len(self.children), 1)

    async def test_interrupted_checkpoint(self):
        result = await self.post("create", name="Review")
        auth = {k: result[k] for k in ("code", "token")}
        saved = self.data / "rooms" / (auth["code"] + ".json")
        self.assertEqual(saved.stat().st_mode & 0o777, 0o600)
        saved.with_suffix(".json.tmp").write_text('{"code":')
        self.children[0].kill()
        await self.wait_ready(2)
        await self.post("state", **auth)
        self.assertFalse(saved.with_suffix(".json.tmp").exists())
