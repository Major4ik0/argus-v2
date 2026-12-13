"""Simulate silent transport, reconnect and expiry through the Live Access endpoint."""
import asyncio
import json
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from uuid import uuid4

from fastapi import WebSocket

from backend.app.api.v1 import live_access
from backend.app.services import session_manager


class SessionPresenceTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.identifier = uuid4()
        self.expiry = datetime.now(timezone.utc) + timedelta(seconds=5)

        async def account(_token):
            if self.expiry <= datetime.now(timezone.utc):
                return None
            return {
                "username": "presence-fixture", "session_id": self.identifier, "session_expires_at": self.expiry,
            }

        self.enterContext(patch.object(live_access, "active_account", side_effect=account))
        self.enterContext(patch.object(session_manager, "pending", {}))

    async def connect(self):
        incoming, outgoing = asyncio.Queue(), asyncio.Queue()
        incoming.put_nowait({"type": "websocket.connect"})
        socket = WebSocket({
            "type": "websocket", "scheme": "ws", "path": "/ws/access", "server": ("fixture", 80),
            "headers": [(b"origin", b"http://fixture"), (b"cookie", b"argus_session=fixture")],
        }, incoming.get, outgoing.put)
        task = asyncio.create_task(live_access.access_socket(socket))

        async def stop():
            if not task.done():
                await incoming.put({"type": "websocket.disconnect", "code": 1000})
            await asyncio.wait_for(task, 2)

        async def read():
            return await asyncio.wait_for(outgoing.get(), 2)

        self.addAsyncCleanup(stop)
        self.assertEqual((await read())["type"], "websocket.accept")
        self.assertEqual(json.loads((await read())["text"]), {"type": "access"})
        return incoming, read, stop

    async def test_silent_connection_times_out_and_reconnect_restores_presence(self):
        with patch.object(live_access, "CONTACT_TIMEOUT", .15):
            _, read, stop = await self.connect()
            self.assertEqual((await read())["code"], 1001)
            await stop()
        self.assertEqual(session_manager.presence(), {})

        first, _, first_stop = await self.connect()
        second, _, second_stop = await self.connect()
        await first.put({
            "type": "websocket.receive",
            "text": '{"type":"presence","module":"journal","active":true}',
        })
        await second.put({
            "type": "websocket.receive",
            "text": '{"type":"presence","module":"not-allowed?secret=ignored"}',
        })
        for _ in range(10):
            if session_manager.presence().get(self.identifier) == (2, {"journal"}):
                break
            await asyncio.sleep(.01)
        self.assertEqual(session_manager.presence(), {self.identifier: (2, {"journal"})})
        await first_stop()
        await second_stop()
        self.assertEqual(session_manager.presence(), {})

    async def test_expiry_closes_live_connection(self):
        self.expiry = datetime.now(timezone.utc) + timedelta(seconds=.3)
        _, read, stop = await self.connect()
        self.assertEqual(json.loads((await read())["text"]), {"type": "access"})
        self.assertEqual((await read())["code"], 1008)
        await stop()
