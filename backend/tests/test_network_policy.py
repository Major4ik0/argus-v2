import asyncio
import os
import unittest
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from uuid import uuid4

from fastapi import FastAPI, Request
from httpx import ASGITransport, AsyncClient

from backend.app.api.v1.network import router
from backend.app.core.database import get_db_connection
from backend.app.services import network_policy
from backend.app.services.admin_service import AdminService
from backend.app.services.game_restrictions import active_restriction, ensure_game_restrictions, parse_address
from backend.app.services.network_policy import NetworkMiddleware, RuleIndex, describe, network_of
from backend.app.services.secure_approval import issue


class NetworkPolicyTests(unittest.IsolatedAsyncioTestCase):
    def test_prefixes_and_mapped_addresses(self):
        for target, canonical, size, hosts in [
            ("0.0.0.0/0", "0.0.0.0/0", 4294967296, ["0.0.0.1", "255.255.255.254"]),
            ("192.0.2.1/31", "192.0.2.0/31", 2, ["192.0.2.0", "192.0.2.1"]),
            ("192.0.2.1/32", "192.0.2.1/32", 1, ["192.0.2.1", "192.0.2.1"]),
            ("::ffff:192.0.2.12/120", "192.0.2.0/24", 256, ["192.0.2.1", "192.0.2.254"]),
        ]:
            info = describe(network_of(target), parse_address("::ffff:192.0.2.1"))
            self.assertEqual((info["cidr"], info["addresses"], info["hosts"]), (canonical, size, hosts))
            self.assertTrue(info["contains"])
        self.assertTrue(describe(network_of("2001:db8:0:1::11/64"), parse_address("2001:db8:0:1::"))["contains"])
        for bad in ("192.0.2.12/33", "192.0.2.256", "2001:db8::/129", "fe80::1%eth0"):
            with self.assertRaises(ValueError):
                network_of(bad)

    async def test_middleware_family_overlap_headers_public_and_expiry(self):
        now = datetime.now(timezone.utc)
        policy = RuleIndex()
        policy.install([
            ("journal", "192.0.2.0", "192.0.2.255", now, None),
            ("all", "192.0.2.127", "192.0.2.127", now, None),
            ("kafedra", "2001:db8::", "2001:db8::ffff", now, now + timedelta(milliseconds=60)),
        ])
        app = FastAPI()
        app.add_middleware(NetworkMiddleware)
        for path in ("/journal/api/test", "/kafedra/api/test", "/display", "/api/v1/kiosk/carousel-schedule", "/api/v1/admin/users"):
            app.add_api_route(path, lambda: {"OK": True})
        with patch.object(network_policy, "policy", policy):
            async def call(ip, url):
                async with AsyncClient(transport=ASGITransport(app=app, client=(ip, 1200)), base_url="http://fixture") as client:
                    return (await client.get(url, headers={"X-Forwarded-For": "203.0.113.8", "X-Real-IP": "203.0.113.8"})).status_code

            self.assertEqual(await call("::ffff:192.0.2.0", "/journal/api/test"), 403)
            self.assertEqual(await call("192.0.2.255", "/journal/api/test"), 403)
            self.assertEqual(await call("192.0.2.99", "/api/v1/admin/users"), 200)
            self.assertEqual(await call("192.0.2.127", "/api/v1/admin/users"), 401)
            self.assertEqual(await call("192.0.2.127", "/display"), 200)
            self.assertEqual(await call("192.0.2.127", "/api/v1/kiosk/carousel-schedule"), 200)
            self.assertEqual(await call("2001:db8::ffff", "/kafedra/api/test"), 403)
            await asyncio.sleep(.075)
            self.assertEqual(await call("2001:db8::ffff", "/kafedra/api/test"), 200)

    async def test_unavailable_database_preserves_snapshot_and_new_rule_closes_websocket(self):
        now = datetime.now(timezone.utc)
        policy = RuleIndex()
        policy.install([("journal", "192.0.2.12", "192.0.2.12", now, None)])

        class Unavailable:
            @asynccontextmanager
            async def acquire(self):
                raise OSError("fixture: temporary database outage")
                yield

        incoming, outgoing = asyncio.Queue(), asyncio.Queue()

        async def socket(scope, receive, send):
            await send({"type": "websocket.accept"})
            await receive()

        with patch.object(network_policy, "policy", policy), patch.object(network_policy.database, "pool", Unavailable()):
            with self.assertRaises(OSError):
                await network_policy.refresh()
            self.assertEqual(policy.blocked_scopes(parse_address("192.0.2.12")), {"journal"})
            route = NetworkMiddleware(socket)
            scope = {"type": "websocket", "client": ("192.0.2.13", 5000), "path": "/journal/ws"}
            task = asyncio.create_task(route(scope, incoming.get, outgoing.put))
            try:
                self.assertEqual((await asyncio.wait_for(outgoing.get(), 2))["type"], "websocket.accept")
                policy.install([("journal", "192.0.2.0", "192.0.2.255", now, None)])
                self.assertEqual(await asyncio.wait_for(outgoing.get(), 2), {"type": "websocket.close", "code": 1008})
                await asyncio.wait_for(task, 2)
                policy.install([])
                reopened = asyncio.create_task(route(scope, incoming.get, outgoing.put))
                self.assertEqual((await asyncio.wait_for(outgoing.get(), 2))["type"], "websocket.accept")
                await incoming.put({"type": "websocket.disconnect"})
                await asyncio.wait_for(reopened, 2)
            finally:
                task.cancel()
                await asyncio.gather(task, return_exceptions=True)


@unittest.skipUnless(os.environ.get("ARGUS_TEST_DATABASE_URL"), "requires disposable PostgreSQL")
class NetworkDatabaseTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        import asyncpg

        dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
        name = "argus_network_test_" + uuid4().hex
        owner = await asyncpg.connect(dsn)
        self.addAsyncCleanup(owner.close)
        await owner.execute(f'CREATE DATABASE "{name}"')
        self.addAsyncCleanup(owner.execute, f'DROP DATABASE "{name}" WITH (FORCE)')
        self.conn = await asyncpg.connect(dsn, database=name)
        self.addAsyncCleanup(self.conn.close)
        self.service = AdminService(self.conn)
        await self.service.init_tables_and_seed()
        await ensure_game_restrictions(self.conn)
        await self.conn.execute("""
            INSERT INTO public.argus_users (username, role) VALUES ('owner','root'), ('member','user'), ('operator','admin')
        """)
        for token, name, ip in [
            ("owner-fixture", "owner", "192.0.2.10"), ("operator-fixture", "operator", "192.0.2.11"),
            ("blocked-fixture", "member", "198.51.100.0"), ("other-fixture", "member", "203.0.113.20"),
        ]:
            await self.service.remember_session(token, name, ip=ip)
        app = FastAPI()
        app.include_router(router, prefix="/network")
        app.dependency_overrides[get_db_connection] = lambda: self.conn
        self.client = await self.enterAsyncContext(AsyncClient(
            transport=ASGITransport(app=app, client=("192.0.2.10", 12345)),
            base_url="http://fixture", headers={"Authorization": "Bearer owner-fixture"},
        ))

    async def test_rule_approval_self_protection_history_and_scoped_revocation(self):
        body = {"target": "198.51.100.44/24", "scope": "all", "reason": "Синтетическое сетевое правило"}
        preview = await self.client.post("/network/rules/preview", json=body)
        self.assertEqual(preview.status_code, 200, preview.text)
        plan = preview.json()
        self.assertEqual((plan["cidr"], plan["affected"], plan["approval_required"]), ("198.51.100.0/24", 1, True))
        self.assertEqual((await self.client.post("/network/rules/apply", json={**body, "revision": plan["revision"]})).status_code, 403)

        self_body = {**body, "target": "192.0.2.0/24"}
        own = (await self.client.post("/network/rules/preview", json=self_body)).json()
        self.assertTrue(own["self_block"])
        self.assertEqual((await self.client.post("/network/rules/apply", json={**self_body, "revision": own["revision"]})).status_code, 409)

        code, _ = await issue(self.conn, "owner", "network_change", "network", {"revision": plan["revision"]})
        applied = await self.client.post("/network/rules/apply", json={**body, "revision": plan["revision"], "approval": code})
        self.assertEqual(applied.status_code, 200, applied.text)
        self.assertEqual(applied.json()["revoked"], 1)
        self.assertIsNone(await self.service.resolve_session("blocked-fixture"))
        self.assertEqual(await self.service.resolve_session("other-fixture"), "member")
        with self.assertRaises(PermissionError):
            await self.service.remember_session("reentry-fixture", "member", ip="198.51.100.255")
        history = (await self.client.get("/network/tables/history")).json()["items"]
        self.assertEqual(history[0]["details"]["revoked_sessions"], 1)
        denied = await self.client.get("/network/tables/rules", headers={"Authorization": "Bearer operator-fixture"})
        self.assertEqual(denied.status_code, 403)

    async def test_registry_and_legacy_game_rule(self):
        added = await self.client.post("/network/subnets", json={"name": "Подсеть стенда", "cidr": "2001:db8:1::7/64"})
        self.assertEqual(added.status_code, 201, added.text)
        data = (await self.client.get("/network/tables/subnets?search=подсеть")).json()
        self.assertEqual(data["items"][0]["prefix"], "2001:db8:1::/64")
        await self.conn.execute("""
            INSERT INTO public.argus_game_restrictions (kind,target,ip_from,ip_to,starts_at)
            VALUES ('ip', '198.51.100.0/24', '198.51.100.0', '198.51.100.255', now())
        """)
        request = Request({"type": "http", "client": ("198.51.100.0", 80)})
        self.assertTrue((await active_restriction(self.conn, "member", request))["blocked"])
        self.assertEqual((await self.client.get("/network/tables/rules")).json()["total"], 0)
        intersections = (await self.client.get("/network/subnet-rules?cidr=198.51.100.0/25")).json()
        self.assertEqual(intersections["total"], 1)
