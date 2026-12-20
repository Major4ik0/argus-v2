import ssl
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from backend.app.api.v1 import kiosk
from backend.app.core.database import get_db_connection
from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.services import ad_auth
from backend.app.services.network_policy import public_display
from backend.app.services.vision.ws_manager import KioskWebSocketManager


class DisplayAccessTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app = FastAPI()
        app.include_router(kiosk.router)
        app.dependency_overrides[get_db_connection] = lambda: None
        self.app = app
        self.client = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)

    async def test_guests(self):
        for path in ("/photos/0", "/video-feed", "/video_feed", "/admin/video-feed",
                     "/stats", "/admin/settings"):
            self.assertFalse(public_display("/api/v1/kiosk" + path, "GET"))
            self.assertIn((await self.client.get(path)).status_code, (401, 403), path)
        self.assertEqual((await self.client.get("/media-access")).json(),
                         {"video": False, "photos": False})

    async def test_display_fields_and_permissions(self):
        config = {"camera_source": "private", "ticker_text": "hello", "future_field": "secret"}
        with patch.object(kiosk.settings_service, "get_config", AsyncMock(return_value=config)):
            self.assertEqual((await self.client.get("/settings")).json(), {"ticker_text": "hello"})
            user = AuthenticatedUser(username="viewer")
            self.app.dependency_overrides[get_current_user] = lambda: user
            for path in ("/admin/settings", "/photos/0", "/stats"):
                self.assertEqual((await self.client.get(path)).status_code, 403)
            user.permissions["can_manage_kiosk"] = True
            response = await self.client.get("/admin/settings")
            self.assertEqual(response.json()["camera_source"], "private")

    async def test_websocket_separation(self):
        manager = KioskWebSocketManager()
        guest, admin = [SimpleNamespace(state=SimpleNamespace(camera_authorized=value),
                                        send_json=AsyncMock()) for value in (False, True)]
        manager.active_connections.extend([guest, admin])
        event = {"event": "FACE_RECOGNITION", "teacher_id": 1}
        await manager.broadcast(event)
        guest.send_json.assert_not_called()
        admin.send_json.assert_awaited_once_with(event)
        update = {"event": "SETTINGS_UPDATED", "settings": {"camera_source": "private", "font_scale": "large"}}
        await manager.broadcast(update)
        guest.send_json.assert_awaited_once_with({"event": "SETTINGS_UPDATED", "settings": {"font_scale": "large"}})
        self.assertIn("camera_source", update["settings"])

    def test_ldaps_only(self):
        config = {"ad_server": "directory.example", "ad_domain": "example"}
        with patch.object(ad_auth, "Server", side_effect=OSError) as server:
            self.assertEqual(ad_auth._sync_authenticate_ad_with_profile("test", "test", config), (False, None))
            server.assert_called_once()
            self.assertTrue(server.call_args.kwargs["use_ssl"])
            self.assertEqual(server.call_args.kwargs["tls"].validate, ssl.CERT_REQUIRED)
            config["ad_server"] = "ldap://directory.example"
            self.assertEqual(ad_auth._sync_authenticate_ad_with_profile("test", "test", config), (False, None))
            server.assert_called_once()
