import asyncio
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI, Request
import httpx
from backend.app import cs, tavern, game_hub, game_profiles


class Gates(unittest.IsolatedAsyncioTestCase):
    async def test_unconfirmed(self):
        path = Path(self.enterContext(TemporaryDirectory()))/"profiles.sqlite"
        self.enterContext(patch.object(game_profiles,"DB",path))
        app = FastAPI()
        app.state.cs = (None,"fixture",SimpleNamespace(returncode=None))

        async def session(request: Request):
            request.state.game_account = dict(id=45,username="private")
            return "user"

        app.include_router(game_hub.router)
        app.include_router(cs.router)
        app.include_router(tavern.router)
        app.dependency_overrides[tavern.require_tavern_access] = session
        self.enterContext(patch.object(tavern,"require_tavern_access",session))
        self.enterContext(patch.object(cs,"require_tavern_access",session))
        self.enterContext(patch.object(cs.gm,"stopped",return_value=False))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url="http://fixture") as client:
            for endpoint in ("api/create","api/join","cs/lobby"):
                r = await client.post("/tavern/"+endpoint,json={"name":"Fake"})
                self.assertEqual(r.status_code,403)
            for endpoint in ("api/events","cs/account","hub/ratings",
                             "hub/play/10af28d9-39fd-4e8d-a103-577b6ac8b5a1"):
                self.assertEqual((await client.get("/tavern/"+endpoint)).status_code,403)

            sent = []
            async def send(message):
                sent.append(message["type"])
            await app(dict(type="websocket",scheme="ws",path="/tavern/cs/room",app=app,
                           headers=[(b"host",b"fixture"),(b"origin",b"http://fixture")],
                           query_string=b"code=123456"),asyncio.Queue().get,send)
            self.assertEqual(sent,["websocket.close"])

            route="/tavern/hub/profile"
            self.assertIsNone((await client.get(route)).json()["nick"])
            body=dict(action="choose",revision=0,name="Example")
            self.assertEqual((await client.post(route,json=body)).status_code,200)
            self.assertEqual((await client.post(route,json=body)).status_code,409)
            self.assertEqual((await client.post(route,json=dict(action="grant",revision=1))).status_code,403)
            result=await client.get(route)
            self.assertNotIn("private",result.text)
            self.assertEqual(result.json()["nick"],"Example")
            self.assertNotIn("public",result.json())
            request = SimpleNamespace(state=SimpleNamespace(game_account=dict(id=45)))
            original = await game_hub.profile_api.identity(request)
            await game_hub.profile_api.act(45,7,game_hub.profile_api.Action(action="grant",revision=1),True)
            rename = await client.post(route,json=dict(action="choose",revision=2,name="PlayerTwo"))
            self.assertEqual(rename.status_code,200)
            self.assertEqual(await game_hub.profile_api.identity(request),(original[0],"PlayerTwo"))

