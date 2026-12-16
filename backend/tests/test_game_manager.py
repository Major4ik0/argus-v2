import asyncio
from datetime import datetime

import httpx
import unittest
from unittest.mock import patch
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import FastAPI

from backend.app import game_manager as gm
from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.game_metrics import Protection


class GameManagerTests(unittest.TestCase):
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
        actor = AuthenticatedUser("test", role="root")
        app.dependency_overrides[get_current_user] = lambda: actor

        async def check():
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app),
                base_url="http://test/api/v1/admin/",
            ) as c:
                r = await c.get("games")
                assert r.status_code == 200
                for role in ["admin", "user", "teacher"]:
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
        from collections import deque

        a = gm.Alerts()
        self.enterContext(patch.object(gm.settings, "alerts", a))
        self.enterContext(patch.object(gm, "history", deque()))
        self.enterContext(patch.object(gm, "last", {}))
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
        self.assertIn('cs', gm.limited)
        for t in (33, 99):
            guard.check(dict(cpu=60, ram=None), t)
        self.assertFalse(gm.limited)
