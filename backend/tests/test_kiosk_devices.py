import asyncio
import os
import unittest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import asyncpg
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from backend.app.api.v1 import kiosk, kiosk_devices
from backend.app.core.database import get_db_connection, init_kiosk_tables
from backend.app.core.security import AuthenticatedUser, get_current_user, get_optional_user


@unittest.skipUnless(os.getenv("ARGUS_TEST_DATABASE_URL"), "requires disposable PostgreSQL")
class DeviceTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
        name = "display_test_" + uuid4().hex
        owner = await asyncpg.connect(dsn)
        self.addAsyncCleanup(owner.close)
        await owner.execute(f'CREATE DATABASE "{name}"')
        self.addAsyncCleanup(owner.execute, f'DROP DATABASE "{name}"')
        pool = await asyncpg.create_pool(dsn, database=name, min_size=1, max_size=4)
        self.pool = pool
        self.addAsyncCleanup(pool.close)
        async with pool.acquire() as conn:
            await conn.execute("CREATE TABLE public.people(mid int primary key)")
            await init_kiosk_tables(conn)

        async def db():
            async with pool.acquire() as conn:
                yield conn

        self.actor = AuthenticatedUser(username="operator", permissions={"can_manage_kiosk": True})
        app = FastAPI()
        app.include_router(kiosk.router, prefix="/api/v1/kiosk")
        app.dependency_overrides[get_db_connection] = db
        app.dependency_overrides[get_current_user] = lambda: self.actor
        app.dependency_overrides[get_optional_user] = lambda: None
        self.enterContext(patch.object(kiosk_devices, "log_audit_event", AsyncMock()))
        self.api = "https://portal.example/api/v1/kiosk/"
        self.client = await self.enterAsyncContext(AsyncClient(
            transport=ASGITransport(app=app), base_url=self.api,
        ))

    async def issue(self):
        response = await self.client.post("devices", json={"name": "Hall"})
        self.assertEqual(response.status_code, 200)
        return response.json()

    async def test_one_time_and_revocation(self):
        ticket = await self.issue()
        body = {"code": ticket["code"]}
        replies = await asyncio.gather(*(self.client.post("devices/pair", json=body) for _ in range(2)))
        self.assertEqual(sorted(r.status_code for r in replies), [200, 400])
        result = await self.client.get("media-access")
        self.assertEqual(result.json(), {"device": "Hall", "photos": False, "video": False})
        self.assertEqual((await self.client.get("devices/avatar/1")).status_code, 403)
        self.assertNotIn(ticket["code"], (await self.client.get("devices")).text)
        self.assertEqual((await self.client.delete("devices/" + ticket["id"])).status_code, 200)
        self.assertNotIn("device", (await self.client.get("media-access")).json())

    async def test_expired_code_and_permissions(self):
        ticket = await self.issue()
        await self.pool.execute("UPDATE public.argus_kiosks SET expires_at=now()-interval '1 minute'")
        result = await self.client.post("devices/pair", json={"code": ticket["code"]})
        self.assertEqual(result.status_code, 400)
        for key in ("photos", "video"):
            response = await self.client.post("devices", json={"name": "Hall", key: True})
            self.assertEqual(response.status_code, 403)
        self.actor.permissions.clear()
        self.assertEqual((await self.client.get("devices")).status_code, 403)


class StreamTests(unittest.IsolatedAsyncioTestCase):
    async def test_video_stops_at_next_check_after_revocation(self):
        from types import SimpleNamespace
        request = SimpleNamespace(is_disconnected=AsyncMock(return_value=False))
        camera = SimpleNamespace(subscribers=0, get_jpeg_frame_with_meta=lambda: (b"frame-data", 1, True))
        clock = SimpleNamespace(monotonic=lambda: 10)
        with patch.object(kiosk, "time", clock), patch.object(kiosk, "face_recognition_service", camera), \
                patch.object(kiosk_devices, "valid", AsyncMock(side_effect=[True, True, False])):
            response = await kiosk.device_video(request)
            frames = response.body_iterator
            self.assertIn(b"frame-data", await anext(frames))
            self.assertEqual(camera.subscribers, 1)
            clock.monotonic = lambda: 15
            with self.assertRaises(StopAsyncIteration):
                await asyncio.wait_for(anext(frames), timeout=1)
            self.assertEqual(camera.subscribers, 0)

    async def test_thumbnail_size(self):
        import cv2
        import numpy as np
        source = np.zeros((720, 1280, 3), dtype=np.uint8)
        _, jpeg = cv2.imencode(".jpg", source)
        small = kiosk_devices.thumbnail(jpeg.tobytes())
        decoded = cv2.imdecode(np.frombuffer(small, np.uint8), cv2.IMREAD_COLOR)
        self.assertEqual(decoded.shape[:2], (72, 128))
