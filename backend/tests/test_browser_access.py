import unittest
from unittest.mock import AsyncMock

from fastapi import FastAPI, HTTPException
from httpx import ASGITransport, AsyncClient

from backend.app.api.v1.admin import LoginResponse
from backend.app.services import browser_access


class BrowserAccessTests(unittest.IsolatedAsyncioTestCase):
    async def test_cookie_writes(self):
        app = FastAPI()
        app.add_middleware(browser_access.BrowserWriteGuard)

        @app.post("/write")
        async def write():
            return True

        async with AsyncClient(transport=ASGITransport(app=app), base_url="https://portal.example",
                               cookies={"argus_session": "fixture"}) as client:
            for headers, status in [
                ({"Origin": "https://portal.example"}, 200),
                ({"Referer": "https://portal.example/page"}, 200),
                ({"Sec-Fetch-Site": "same-origin"}, 200),
                ({"Origin": "https://foreign.example"}, 403),
                ({"Origin": "null"}, 403),
                ({"Origin": "http://portal.example"}, 403),
                ({"Sec-Fetch-Site": "cross-site"}, 403),
                ({}, 403),
            ]:
                response = await client.post("/write", headers=headers)
                self.assertEqual(response.status_code, status, headers)

    def test_no_session_id_in_login_response(self):
        self.assertNotIn("token", LoginResponse.model_fields)

    async def test_pre_ldap_limits(self):
        for counts, blocked in [([120, 8], False), ([121], True), ([1, 9], True)]:
            conn = AsyncMock()
            conn.fetchval.side_effect = counts
            if blocked:
                with self.assertRaises(HTTPException) as error:
                    await browser_access.limit_login(conn, "192.0.2.1", "fixture")
                self.assertEqual(error.exception.status_code, 429)
            else:
                await browser_access.limit_login(conn, "192.0.2.1", "fixture")
            self.assertEqual(conn.fetchval.await_count, len(counts))
