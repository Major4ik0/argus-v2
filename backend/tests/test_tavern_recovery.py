"""Run on Linux with Node >=18 from repository root."""
import asyncio
import logging
import json
from collections import deque
import os
from pathlib import Path
import signal
import socket
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import httpx
from backend.app import tavern as t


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
            if "TAVERN_ARGUS_PROXY_KEY" in kwargs.get("env", {}):
                self.assertNotIn("DB_PASSWORD", kwargs["env"])
                self.assertNotIn("SOURCE_DB_PASSWORD", kwargs["env"])
                self.assertNotIn("NODE_OPTIONS", kwargs["env"])
            child = await spawn(*args, **kwargs)
            self.children.append(child)
            return child

        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        self.data = Path(self.enterContext(tempfile.TemporaryDirectory()))
        gm = t.gm
        self.enterContext(patch.multiple(
            gm, directory=self.data / "manager", audit=logging.Logger("private"),
            settings=gm.Settings(), history=deque(maxlen=100), confirmed={}, last={},
            control={"tavern": asyncio.Lock()}, paused=set(), draining=set(), restart=set(), limited=set(), lock=asyncio.Lock(),
            state={"tavern": dict(rooms=None, restarts=0)}, clients={},
        ))
        self.addCleanup(gm.close_audit)
        self.enterContext(patch.dict(os.environ, ARGUS_TAVERN_DATA_DIR=str(self.data),
                                     DB_PASSWORD="fixture", SOURCE_DB_PASSWORD="fixture", NODE_OPTIONS=""))
        self.enterContext(patch.object(t, "GAME_PORT", port))
        self.enterContext(patch.object(t, "PROBE_INTERVAL", .25))
        self.enterContext(patch.object(t, "PROBE_TIMEOUT", .4))
        self.enterContext(patch.object(asyncio, "create_subprocess_exec", track))
        await self.enterAsyncContext(t.tavern_lifespan(self.app))
        await self.wait_ready(1)
        self.http = self.app.state.tavern
        self.player = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
        self.players = {}
        self.app.state.tavern_events.headers["x-argus-player"] = self.player
        self.http.headers["x-argus-player"] = self.player

    async def post(self, endpoint, **data):
        default = "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb" if endpoint == "join" else self.player
        player = data.setdefault("playerId", self.players.get(data.get("token"), default))
        response = await self.http.post("/api/"+endpoint, json=data, headers={"x-argus-player":player})
        if endpoint in ("create", "join") and response.status_code == 200:
            self.players[response.json()["token"]] = player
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

    async def test_rated_crash_and_drain(self):
        gm = t.gm
        actor = SimpleNamespace(username="fixture")
        player = "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
        matches = self.data / "leaderboard" / "matches"
        matches.mkdir(parents=True, exist_ok=True)
        mid = "bbbbbbbb-bbbb-4bbb-abbb-bbbbbbbbbbbb"
        (matches / (mid + ".json")).write_text(json.dumps(dict(
            id=mid, version=1, mode="classic", trinkets=False, rounds=10, endedAt=1234,
            entries=[dict(id=player, name="Review", place=1),
                     dict(id="cccccccc-cccc-4ccc-accc-cccccccccccc", name="Opponent", place=2)],
        )))
        before = (await self.post("leaderboard"))["players"]
        self.assertEqual(before[0]["rating"], 1100)
        room = await self.post("create", name="Review", playerId=player)
        auth = {k: room[k] for k in ("code", "token")}
        async with self.app.state.tavern_events.stream("GET", "/api/events", params=auth) as stream:
            lines = stream.aiter_lines()
            self.assertTrue((await anext(lines)).startswith("data: "))
            gm.event("tavern", "Тест")
            await self.post("action", **auth, action="hero", args={"hero": room["state"]["me"]["heroOffers"][0]})
            async with asyncio.timeout(3):
                while not (line := await anext(lines)).startswith("data: "):
                    pass
                self.assertNotIn("Тест", line)
                self.assertNotIn("history", json.loads(line[6:]))
        await self.post("action", **auth, action="start")
        self.children[-1].kill()
        await self.wait_ready(2)
        self.assertEqual((await self.post("leaderboard"))["players"], before)
        await gm.execute("tavern", gm.Command(action="drain"), actor)
        self.assertFalse(gm.load().tavern.enabled)
        self.assertEqual(gm.state["tavern"]["status"], "Ожидает завершения матчей")
        self.assertEqual((await self.post("state", **auth))["state"]["phase"], "recruit")
        self.assertEqual((await self.http.post("/api/create", json={"name":"New", "playerId": self.player})).status_code, 400)
        async with self.app.state.tavern_events.stream("GET", "/api/events", params=auth) as stream:
            lines = stream.aiter_lines()
            self.assertTrue((await anext(lines)).startswith("data: "))
        await gm.execute("tavern", gm.Command(action="finish"), actor)
        await asyncio.wait_for(self.children[-1].wait(), 6)
        self.assertEqual(len(list(matches.glob("*.json"))), 1)
        self.assertFalse(list((self.data / "rooms").glob("*.json")))
        gm.settings = gm.load()
        with self.assertRaises(gm.HTTPException) as error:
            await gm.execute("tavern", gm.Command(action="restart"), actor)
        self.assertEqual(error.exception.status_code, 409)
        await asyncio.sleep(1.2)
        self.assertEqual(len(self.children), 2)
        self.assertNotIn("tavern", gm.clients)
        await gm.execute("tavern", gm.Command(action="enable"), actor)
        await self.wait_ready(3)
        self.assertEqual((await self.post("leaderboard"))["players"], before)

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
        self.enterContext(patch.object(t.profile_api, "identity", return_value=(self.player,"Review")))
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

    async def test_multiple_matches_and_quarantine(self):
        self.enterContext(patch.object(t.gm.settings.tavern, "rooms", 6))
        self.enterContext(patch.object(t.gm.settings.tavern, "matches", 6))
        await t.gm.sync("tavern")
        import json
        matches = []
        for i in range(6):
            result = await self.post("create", name=f"Player{i}", seconds=120)
            auth = {k: result[k] for k in ("code", "token")}
            hero = result["state"]["me"]["heroOffers"][0]
            await self.post("action", **auth, action="hero", args={"hero": hero})
            await self.post("action", **auth, action="start")
            matches.append((auth, (await self.post("state", **auth))["state"]))
        rooms = self.data / "rooms"
        damaged = rooms / (matches.pop()[0]["code"] + ".json")
        original = damaged.read_bytes()
        for generation, content in enumerate((original[:100], json.dumps({
                **json.loads(original), "players": [{}]}).encode()), 2):
            self.children[-1].kill()
            await self.children[-1].wait()
            damaged.write_bytes(content)
            await self.wait_ready(generation)
            self.assertFalse(damaged.exists())
            copies = list((rooms / "quarantine").glob("*.json"))
            self.assertEqual(len(copies), generation-1)
            self.assertIn(content, [p.read_bytes() for p in copies])
            for auth, before in matches:
                after = (await self.post("state", **auth))["state"]
                for key in ("code", "round", "phase", "deadline", "me"):
                    self.assertEqual(before[key], after[key])
            self.assertEqual((await self.http.get("/_health")).headers["x-rooms"], "5")

    async def assert_storage_failure(self, full):
        result = await self.post("create", name="Review")
        auth = {k: result[k] for k in ("code", "token")}
        saved = self.data / "rooms" / (auth["code"] + ".json")
        before = saved.read_bytes()
        if full:
            # Linux returns real ENOSPC on write without filling the host filesystem.
            saved.with_suffix(".json.tmp").symlink_to("/dev/full")
        else:
            saved.parent.chmod(0o500)
        child = self.children[0]
        try:
            with self.assertRaises(httpx.TransportError):
                await self.post("action", **auth, action="hero",
                                args={"hero": result["state"]["me"]["heroOffers"][0]})
            self.assertEqual(await asyncio.wait_for(child.wait(), 5), 1)
        finally:
            saved.parent.chmod(0o700)
        self.assertEqual(saved.read_bytes(), before)
        await self.wait_ready(2)
        restored = (await self.post("state", **auth))["state"]
        self.assertIsNone(restored["me"]["hero"])
        await self.post("action", **auth, action="hero",
                        args={"hero": result["state"]["me"]["heroOffers"][0]})

    @unittest.skipUnless(Path("/dev/full").exists(), "Linux ENOSPC fixture")
    async def test_disk_full(self):
        await self.assert_storage_failure(True)

    @unittest.skipIf(os.geteuid() == 0, "root bypasses directory permissions")
    async def test_read_only(self):
        await self.assert_storage_failure(False)

    @unittest.skipUnless(os.getenv("ARGUS_TEST_TAVERN_BROWSER"), "requires Playwright Chromium")
    async def test_browser_reconnect(self):
        import secrets
        import uvicorn
        from fastapi import FastAPI
        from playwright.async_api import async_playwright

        self.enterContext(patch.object(t.profile_api, "identity", return_value=(self.player,"Review")))
        app = FastAPI()
        app.state = self.app.state
        app.include_router(t.router)

        @app.get("/")
        async def home():
            return t.Response("<!doctype html><title>Fixture</title>", media_type="text/html")

        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            url = f"http://127.0.0.1:{sock.getsockname()[1]}"
            config = uvicorn.Config(app, lifespan="off", access_log=False, log_level="error",
                                    timeout_graceful_shutdown=3)
            server = uvicorn.Server(config)
            serving = asyncio.create_task(server.serve(sockets=[sock]))
            try:
                async with asyncio.timeout(10):
                    while not server.started:
                        if serving.done():
                            await serving
                        await asyncio.sleep(.05)
                with patch.object(t, "game_session", return_value=("user", None)), \
                        patch.object(t, "active_account", return_value={"username": "review", "session_id": "1"}):
                    async with async_playwright() as pw:
                        browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                        try:
                            page = await browser.new_page()
                            await page.goto(url)
                            self.assertEqual(await page.evaluate(
                                "async () => (await fetch('/tavern/api/info')).status"), 404)
                            token = secrets.token_hex(16)
                            await page.context.add_cookies([{
                                "name": t.ARGUS_SESSION_COOKIE, "value": token, "url": url, "httpOnly": True}])
                            await page.evaluate("""async phrase => {
                              const post = async (path, body) => {
                                const r = await fetch('/tavern/'+path, {method:'POST',
                                  headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
                                if (!r.ok) throw Error('HTTP '+r.status);
                                return r.status === 204 ? null : r.json();
                              };
                              await post('activate', {phrase});
                              const {code,token} = await post('api/create', {name:'Browser'});
                              window.errors = 0;
                              window.events = [];
                              const stream = new EventSource('/tavern/api/events?'+new URLSearchParams({code,token}));
                              stream.onerror = () => window.errors++;
                              stream.onmessage = e => window.events.push(JSON.parse(e.data).me.id);
                            }""", t.ENTRY_PHRASE.decode())
                            await page.wait_for_function("window.events.length === 1")
                            self.children[0].kill()
                            await self.wait_ready(2)
                            await page.wait_for_function("window.errors > 0 && window.events.length >= 2")
                            self.assertEqual(len(set(await page.evaluate("window.events"))), 1)
                        finally:
                            await browser.close()
            finally:
                server.should_exit = True
                await serving

    async def test_validation_does_not_initialize_card_state(self):
        import json
        result = await self.post("create", name="Review")
        auth = {key: result[key] for key in ("code", "token")}
        saved = self.data / "rooms" / (auth["code"] + ".json")
        self.children[0].kill()
        await self.children[0].wait()
        room = json.loads(saved.read_bytes())
        player = room["players"][0]
        # Pricing this upgrade lazily creates heroCardState after view clones the board.
        player["board"] = [{"battlecruiser": True, "keywords": [], "uid": 1}]
        player["shopSpells"] = [{"battlecruiserUpgrade": True, "cost": 1}]
        saved.write_text(json.dumps(room))
        await self.wait_ready(2)
        first = (await self.post("state", **auth))["state"]["me"]
        self.assertNotIn("heroCardState", first["board"][0])

    async def test_closed_before_poll_survives_kill(self):
        gm = t.gm
        wanted = ["Создание комнаты", "Лимит комнат", "Лимит игроков", "Закрытие комнаты"]
        gm.settings.alerts.tavernEvents = wanted
        gm.settings.tavern.rooms = gm.settings.tavern.players = 1
        await gm.sync("tavern")
        # No successful poll can see the room, even on a slow runner.
        async with gm.control["tavern"]:
            room = await self.post("create", name="Review")
            await self.post("leave", code=room["code"], token=room["token"])
            self.children[0].kill()
            await self.children[0].wait()
        await self.wait_ready(2)
        self.assertEqual(gm.state["tavern"]["rooms"], [])
        self.assertCountEqual([row["title"] for row in gm.history], wanted)
        gm.last.clear()
        await gm.sync("tavern")
        self.assertCountEqual([row["title"] for row in gm.history], wanted)
        self.assertIsNone(json.loads((self.data / "events.json").read_text())["pending"])

    async def test_parallel_limit_and_admin_stop(self):
        results = await asyncio.gather(*(self.http.post('/api/create', json={'name':f'User{i}', 'playerId':self.player}) for i in range(12)))
        self.assertEqual(sum(r.status_code==200 for r in results),5)
        await t.gm.sync('tavern')
        rooms=t.gm.state['tavern']['rooms']
        self.assertEqual(len(rooms),5)
        self.assertNotIn('token',str(rooms))
        await t.gm.sync('tavern',{'action':'close','code':rooms[0]['code']})
        self.assertEqual(len(t.gm.state['tavern']['rooms']),4)
        self.enterContext(patch.object(t.gm.settings.tavern,'enabled',False))
        self.assertFalse(await t.gm.sync('tavern'))
        await asyncio.wait_for(self.children[0].wait(),4)
        self.assertFalse(list((self.data/'rooms').glob('*.json')))

    async def test_admin_kick_does_not_assign_bot_results_to_player(self):
        import json
        first = await self.post("create", name="Review")
        second = await self.post("join", name="Review", code=first["code"])
        for participant in (first, second):
            await self.post("action", code=first["code"], token=participant["token"], action="hero",
                            args={"hero": participant["state"]["me"]["heroOffers"][0]})
        await self.post("action", code=first["code"], token=first["token"], action="start")
        await t.gm.sync("tavern", {"action": "kick", "code": first["code"],
                                   "player": second["state"]["me"]["id"]})
        saved = json.loads((self.data / "rooms" / (first["code"] + ".json")).read_text())
        self.assertIn("ratingId", saved["players"][0])
        self.assertNotIn("ratingId", saved["players"][1])
        self.assertTrue(saved["players"][1]["bot"])
        self.assertNotEqual(second["token"], saved["players"][1]["token"])
        self.assertEqual(t.gm.state["tavern"]["rooms"][0]["members"], ["Review"])
