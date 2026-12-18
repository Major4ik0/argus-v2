import asyncio
import logging
import json
from collections import deque
from datetime import datetime

import httpx
import unittest
from unittest.mock import patch, AsyncMock
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import FastAPI

from backend.app import game_manager as gm
from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.game_metrics import Protection


class GameManagerTests(unittest.TestCase):
    def setUp(self):
        directory = Path(self.enterContext(TemporaryDirectory()))
        self.enterContext(
            patch.multiple(
                gm,
                directory=directory,
                audit=logging.Logger("private"),
                settings=gm.Settings(),
                history=deque(maxlen=100),
                confirmed={},
                last={},
                lock=asyncio.Lock(),
                inbox_error=False,
                read_errors=[],
                limited=set(),
                clients={},
            )
        )
        self.addCleanup(gm.close_audit)

    def test_no_game_rows_in_shared_log(self):
        from backend.app.api.v1.logs import BroadcastLogHandler
        from unittest.mock import Mock

        ws = Mock()
        rows = deque()
        handler = BroadcastLogHandler(rows, ws)
        for logger, text in [
            ("app.cs", "failure"),
            ("backend.app.tavern", "failure"),
            ("uvicorn.access", "POST /api/v1/admin/games/tavern"),
            ("httpx", "GET http://127.0.0.1:8779/_health"),
            ("app.game_manager", "failure"),
            ("argus.schedule", "ordinary"),
        ]:
            handler.emit(
                logging.LogRecord(logger, logging.WARNING, "", 1, text, (), None)
            )
        self.assertEqual([r["message"] for r in rows], ["ordinary"])
        ws.broadcast_log.assert_called_once_with(rows[0])

    def test_revision(self):
        app = FastAPI()
        app.include_router(gm.router)
        db = AsyncMock()
        db.fetchval.return_value = 7
        db.fetch.return_value = []
        app.dependency_overrides[gm.get_db_connection] = lambda: db
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            "owner", role="root"
        )

        async def edit():
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app),
                base_url="http://test/api/v1/admin/",
            ) as c:
                draft = (await c.get("games")).json()["settings"]
                self.assertEqual(draft["revision"], 0)
                changes = [
                    dict(draft, tavern=dict(draft["tavern"], rooms=n)) for n in (6, 7)
                ]
                responses = await asyncio.gather(
                    *(c.put("games", json=d) for d in changes)
                )
                codes = [r.status_code for r in responses]
                self.assertEqual(sorted(codes), [200, 409])
                self.assertIn("Обновите", responses[codes.index(409)].json()["detail"])
                self.assertEqual(gm.load().revision, 1)
                self.assertEqual(
                    gm.load().tavern.rooms, changes[codes.index(200)]["tavern"]["rooms"]
                )
                draft.pop("revision")
                self.assertEqual((await c.put("games", json=draft)).status_code, 409)
                current = (await c.get("games")).json()["settings"]
                current["alerts"]["enabled"] = False
                self.assertEqual((await c.put("games", json=current)).status_code, 200)
                response = await c.post("games/cs", json={"action": "test"})
                self.assertFalse(response.json()["delivered"])
                self.assertIn("выключены", response.json()["message"])
                self.assertEqual(len(gm.history), 0)

        asyncio.run(edit())

    def test_receipt_and_history_commit_together(self):
        for i in range(102):
            gm.event("cs", "Тест", count=i + 1)
        batch = {"id": "a" * 36, "counts": {"Сбой": 4}}
        with patch.object(gm, "write", side_effect=OSError("ENOSPC")):
            gm.receive_batch("cs", batch)
        self.assertNotIn("cs", gm.confirmed)
        self.assertTrue(gm.inbox_error)
        gm.receive_batch("cs", batch)
        gm.history, gm.confirmed = gm.load_inbox()
        gm.receive_batch("cs", {"id": "b" * 36, "counts": {"Подключение": 1}})
        gm.last.clear()
        gm.receive_batch("cs", batch)
        self.assertEqual(gm.confirmed["cs"], ["b" * 36, batch["id"]])
        self.assertEqual(len(gm.history), 100)
        self.assertEqual(gm.history[-1]["count"], 4)
        self.assertEqual([x["count"] for x in gm.history if x["title"] == "Сбой"], [4])
        gm.settings.alerts.enabled = False
        gm.receive_batch("tavern", batch)
        self.assertEqual(gm.load_inbox()[1]["tavern"][0], batch["id"])
        self.assertFalse(any(x["game"] == "tavern" for x in gm.history))

    def test_window(self):
        w = gm.Window(day=6, start="22:00", end="02:00")
        assert w.contains(datetime(2026, 1, 5, 1))
        assert not w.contains(datetime(2026, 1, 5, 2))
        assert not w.contains(datetime(2026, 1, 6, 1))

    def test_guard(self):
        with self.assertRaises(ValueError):
            gm.Guard(cpu=[90, 70, 80])
        with self.assertRaises(ValueError):
            gm.CS(rooms=31)
        g = Protection()
        for t in (1, 20):
            g.check(dict(cpu=90, ram=50), t)
            assert not gm.limited
        g.check(dict(cpu=90, ram=50), 32)
        assert "cs" in gm.limited
        for t in (33, 94):
            g.check(dict(cpu=60, ram=50), t)
        assert not gm.limited

    def test_loop_latency(self):
        guard = Protection()
        for t in (1, 33):
            guard.check(dict(cpu=10, ram=20, loop_ms=220), t)
        self.assertIn("cs", gm.limited)
        for t in (40, 102):
            guard.check(dict(cpu=10, ram=20, loop_ms=5), t)
        self.assertFalse(gm.limited)

    def test_legacy_config(self):
        old = gm.Settings().model_dump()
        old.pop("revision")
        old["alerts"]["enabled"] = False
        old["tavern"]["enabled"] = False
        (gm.directory / "settings.json").write_text(json.dumps(old))
        loaded = gm.load()
        self.assertEqual(loaded.revision, 0)
        self.assertFalse(loaded.alerts.enabled)
        self.assertFalse(loaded.tavern.enabled)

    def test_cs_manifest(self):
        from backend.app.cs_assets import missing_files, required_files

        root = Path(__file__).resolve().parents[2] / "cs"
        available = set(required_files(root))
        self.assertIn("public/maps/de_dust2.bsp", available)
        self.assertEqual(len(missing_files(root, available.__contains__)), 1)
        available.add("vendor/xash/dist/index.js")
        self.assertFalse(missing_files(root, available.__contains__))
        available.remove("public/game.dat")
        self.assertEqual(
            missing_files(root, available.__contains__), ["public/game.dat"]
        )

    def test_backup(self):
        tmp_path = Path(self.enterContext(TemporaryDirectory()))
        self.enterContext(patch.object(gm, "directory", tmp_path))
        config = gm.Settings()
        config.cs.enabled = False
        gm.write("backup.json", config)
        (tmp_path / "settings.json").write_text("{")
        assert not gm.load().cs.enabled

    def test_permissions(self):
        app = FastAPI()
        app.include_router(gm.router)
        db = AsyncMock()
        db.fetchval.return_value = 7
        db.fetch.return_value = []
        app.dependency_overrides[gm.get_db_connection] = lambda: db
        actor = AuthenticatedUser("test", role="root")
        app.dependency_overrides[get_current_user] = lambda: actor

        async def check():
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app),
                base_url="http://test/api/v1/admin/",
            ) as c:
                r = await c.get("games")
                assert r.status_code == 200
                db.fetchval.return_value = None
                for path in ("games", "games/profiles", "games/profiles/1"):
                    self.assertEqual((await c.get(path)).status_code, 403)
                db.fetchval.return_value = 7
                actor.is_active = False
                self.assertEqual((await c.get("games")).status_code, 403)
                actor.is_active = True
                actor.is_superadmin = True
                for role in ["admin", "user", "teacher", "custom"]:
                    actor.role = role
                    actor.permissions = {"tab_audit": True, "can_view_admin": True}
                    assert (await c.get("games")).status_code == 403
                    assert (
                        await c.put("games", json=r.json()["settings"])
                    ).status_code == 403
                    assert (
                        await c.post("games/cs", json={"action": "test"})
                    ).status_code == 403

        asyncio.run(check())

    def test_notifications(self):

        a = gm.Alerts()
        self.enterContext(patch.object(gm.settings, "alerts", a))
        gm.event("cs", "Сбой")
        gm.event("cs", "Сбой")
        assert len(gm.history) == 1
        a.enabled = False
        gm.event("tavern", "Сбой")
        a.enabled = True
        a.tavern = False
        gm.event("tavern", "Сбой")
        a.tavern = True
        a.tavernEvents = []
        gm.event("tavern", "Сбой")
        a.tavernEvents = ["Сбой"]
        self.enterContext(
            patch.object(gm, "local_now", lambda: datetime(2026, 1, 1, 23, 30))
        )
        a.start, a.end = "22:00", "06:00"
        gm.event("tavern", "Сбой")
        assert len(gm.history) == 1

    def test_cpu_only_recovery(self):
        guard = Protection()
        for t in (1, 32):
            guard.check(dict(cpu=90, ram=None), t)
        self.assertIn("cs", gm.limited)
        for t in (33, 99):
            guard.check(dict(cpu=60, ram=None), t)
        self.assertFalse(gm.limited)
