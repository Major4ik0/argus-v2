"""Application network policy over the existing restriction ledger."""
import asyncio
import json
import logging
import re
from bisect import bisect_right
from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from ipaddress import IPv6Network, ip_network

from fastapi.responses import JSONResponse

from ..core import database
from ..core.config import settings
from .game_restrictions import parse_address

LOCK = "SELECT pg_advisory_xact_lock(684223, 6)"
SCOPES = ("all", "journal", "kafedra", "games")
MODULE_PATHS = (("/journal", "journal"), ("/kafedra", "kafedra"), ("/tavern", "games"))
logger = logging.getLogger(__name__)


def network_of(value):
    value = value.strip()
    if "%" in value:
        raise ValueError("Укажите сетевой адрес без зоны интерфейса")
    network = ip_network(value, strict=False)
    if isinstance(network, IPv6Network) and network.network_address.ipv4_mapped is not None:
        return ip_network((network.network_address.ipv4_mapped, network.prefixlen - 96))
    return network


def address_of(client):
    try:
        return parse_address(client[0]) if client else None
    except ValueError:
        return None


def describe(network, address=None):
    if network.version == 4 and network.prefixlen < 31:
        nodes = [str(network.network_address + 1), str(network.broadcast_address - 1)]
    else:
        nodes = [str(network.network_address), str(network.broadcast_address)]
    return {
        "cidr": str(network), "version": network.version, "mask": str(network.netmask) if network.version == 4 else None,
        "first": str(network.network_address), "last": str(network.broadcast_address),
        "hosts": nodes if network.version == 4 else None,
        "addresses": network.num_addresses if network.version == 4 else None,
        "contains": address in network if address is not None else None,
    }


class RuleIndex:
    def __init__(self):
        self.rows = ()
        self.ranges = {}
        self.boundary = None
        self.ready = False
        self.changed = asyncio.Event()
        self.listeners = {}

    def install(self, rows):
        self.rows = tuple(tuple(row) for row in rows)
        self.ready = True
        self.rebuild(datetime.now(timezone.utc))

    def rebuild(self, now):
        previous = self.ranges
        grouped = defaultdict(list)
        transitions = []
        for scope, first, last, starts, ends in self.rows:
            if ends is not None and ends <= now:
                continue
            if starts > now:
                transitions.append(starts)
                continue
            if ends:
                transitions.append(ends)
            left, right = parse_address(str(first)), parse_address(str(last))
            grouped[scope, left.version].append((int(left), int(right)))
        indexed = {}
        for key, ranges in grouped.items():
            merged = []
            for left, right in sorted(ranges):
                if merged and left <= merged[-1][1] + 1:
                    merged[-1] = merged[-1][0], max(right, merged[-1][1])
                else:
                    merged.append((left, right))
            indexed[key] = (tuple(left for left, _ in merged), tuple(right for _, right in merged))
        self.ranges = indexed
        self.boundary = min(transitions, default=None)
        if previous != indexed:
            self.changed.set()
            self.changed = asyncio.Event()
            for signal, address in tuple(self.listeners.items()):
                if self.scopes(address, previous) != self.scopes(address, indexed):
                    signal.set()

    @staticmethod
    def scopes(address, ranges):
        if address is None:
            return frozenset()
        number = int(address)
        scopes = []
        for scope in SCOPES:
            left, right = ranges.get((scope, address.version), ((), ()))
            index = bisect_right(left, number) - 1
            if index >= 0 and number <= right[index]:
                scopes.append(scope)
        return frozenset(scopes)

    def blocked_scopes(self, address):
        if self.boundary is not None:
            now = datetime.now(timezone.utc)
            if self.boundary <= now:
                self.rebuild(now)
        return self.scopes(address, self.ranges)


policy = RuleIndex()
refresh_lock = asyncio.Lock()


async def read_rules(conn):
    return await conn.fetch("""
        SELECT network_scope, ip_from, ip_to, starts_at, ends_at FROM public.argus_game_restrictions
        WHERE network_scope IS NOT NULL AND enabled AND (ends_at IS NULL OR ends_at > now())
    """)


async def refresh():
    pool = database.pool
    if not pool:
        return
    async with pool.acquire() as conn, refresh_lock:
        if pool is database.pool:
            policy.install(await read_rules(conn))


async def ensure_network_schema(conn):
    await conn.execute("""
        SELECT pg_advisory_xact_lock(684223, 6);
        ALTER TABLE public.argus_game_restrictions
            ADD COLUMN IF NOT EXISTS network_scope text CHECK (network_scope IN ('all', 'journal', 'kafedra', 'games')),
            ADD COLUMN IF NOT EXISTS reason text,
            ADD COLUMN IF NOT EXISTS changed_by text,
            ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
            ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
            ADD COLUMN IF NOT EXISTS expiry_logged_at timestamptz;
        CREATE INDEX IF NOT EXISTS argus_network_rules_active
            ON public.argus_game_restrictions (network_scope, ends_at) WHERE enabled AND network_scope IS NOT NULL;
        CREATE TABLE IF NOT EXISTS public.argus_named_networks (
            id bigserial PRIMARY KEY,
            name text NOT NULL,
            prefix cidr NOT NULL,
            description text NOT NULL DEFAULT '',
            unit text NOT NULL DEFAULT '',
            enabled bool NOT NULL DEFAULT true,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            changed_by text NOT NULL
        );
        ALTER TABLE public.argus_named_networks
            ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
            ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT '',
            ADD COLUMN IF NOT EXISTS enabled bool NOT NULL DEFAULT true,
            ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
            ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
            ADD COLUMN IF NOT EXISTS changed_by text NOT NULL DEFAULT 'migration';
        CREATE UNIQUE INDEX IF NOT EXISTS argus_named_network_name ON public.argus_named_networks (lower(name));
        CREATE OR REPLACE FUNCTION public.argus_notify_network_change() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
        BEGIN
            IF (TG_OP <> 'DELETE' AND NEW.network_scope IS NOT NULL)
                OR (TG_OP <> 'INSERT' AND OLD.network_scope IS NOT NULL) THEN
                PERFORM pg_notify('argus_access_changed', '{"network":true}');
            END IF;
            RETURN NULL;
        END $$;
        DROP TRIGGER IF EXISTS argus_network_changed ON public.argus_game_restrictions;
        CREATE TRIGGER argus_network_changed AFTER INSERT OR UPDATE OR DELETE ON public.argus_game_restrictions
            FOR EACH ROW EXECUTE PROCEDURE public.argus_notify_network_change();
    """)


async def audit(conn, action, actor, identifier, details, *, role="system", entity="network_rule"):
    await conn.execute("""
        INSERT INTO public.argus_audit_log
          (actor_username, actor_role, action_type, entity_type, entity_id, level, details_json)
        VALUES ($1, $2, $3, $4, $5, 'info', $6::jsonb)
    """, actor, role, action, entity, str(identifier), json.dumps(details, ensure_ascii=False))


async def maintenance():
    while True:
        try:
            await refresh()
            if database.pool:
                async with database.pool.acquire() as conn, conn.transaction():
                    expired = await conn.fetch("""
                        UPDATE public.argus_game_restrictions SET expiry_logged_at=now()
                        WHERE id IN (
                            SELECT id FROM public.argus_game_restrictions
                            WHERE network_scope IS NOT NULL AND enabled AND expiry_logged_at IS NULL AND ends_at <= now()
                            ORDER BY ends_at, id LIMIT 250 FOR UPDATE SKIP LOCKED
                        )
                        RETURNING id, target, network_scope, reason, ends_at
                    """)
                    for row in expired:
                        await audit(conn, "NETWORK_RULE_EXPIRED", "system", row["id"], {
                            "target": row["target"], "scope": row["network_scope"], "reason": row["reason"],
                            "ends_at": row["ends_at"].isoformat(), "revoked_sessions": 0,
                        })
        except Exception:
            logger.warning("Не удалось синхронизировать сетевые правила", exc_info=True)
        delay = 5
        if policy.boundary:
            delay = min(delay, max(.01, (policy.boundary - datetime.now(timezone.utc)).total_seconds()))
        await asyncio.sleep(delay)


@asynccontextmanager
async def network_maintenance():
    try:
        await refresh()
    except Exception:
        logger.warning("Первичная синхронизация сетевых правил недоступна", exc_info=True)
    task = asyncio.create_task(maintenance())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)


PUBLIC_DISPLAY = frozenset({
    "/display", "/kiosk", "/api/v1/time", "/api/v1/admin/settings", "/api/v1/kiosk/settings",
    "/api/v1/kiosk/ws",
    "/api/v1/kiosk/carousel-schedule", "/api/v1/references/all",
})


def public_display(path, method):
    return method in ("GET", "HEAD") and (
        path in PUBLIC_DISPLAY or path.startswith("/assets/")
        or re.fullmatch(r"/api/v1/kiosk/(teacher-schedule|personal-schedule)/[0-9]+", path) is not None
    )


class NetworkMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        kind = scope["type"]
        path = scope.get("path", "").rstrip("/")
        if kind not in ("http", "websocket") or public_display(path, scope.get("method", "GET")):
            await self.app(scope, receive, send)
            return
        module = next((name for prefix, name in MODULE_PATHS if path == prefix or path.startswith(prefix + "/")), None)
        address = address_of(scope.get("client"))

        def decision():
            scopes = policy.blocked_scopes(address)
            if not policy.ready:
                return 503
            if "all" in scopes:
                return 401
            return 403 if module in scopes else None

        status = decision()
        if status == 503 and kind == "http" and path == settings.API_V1_STR + "/health":
            await self.app(scope, receive, send)
            return
        if status:
            if kind == "websocket":
                if status == 503 and "websocket.http.response" in scope.get("extensions", {}):
                    await JSONResponse({"detail": "Сетевые правила недоступны"}, 503)(scope, receive, send)
                else:
                    await send({"type": "websocket.close", "code": 1008 if status != 503 else 1013})
            else:
                await JSONResponse(
                    {"detail": "Доступ ограничен сетевым правилом" if status != 503 else "Сетевые правила недоступны"},
                    status, headers={"Cache-Control": "no-store"},
                )(scope, receive, send)
            return

        if kind == "websocket" or path in ("/journal/video_feed", "/api/v1/kiosk/devices/video", "/api/v1/kiosk/admin/video-feed", "/api/v1/kiosk/video_feed", "/api/v1/kiosk/video-feed", "/tavern/api/events"):
            started = False

            async def tracked_send(message):
                nonlocal started
                if message["type"] == "http.response.start":
                    started = True
                await send(message)

            async def monitor():
                while not decision():
                    await policy.changed.wait()

            application = asyncio.create_task(self.app(scope, receive, tracked_send))
            watcher = asyncio.create_task(monitor())
            try:
                done, _ = await asyncio.wait((application, watcher), return_when=asyncio.FIRST_COMPLETED)
                if application in done:
                    await application
                else:
                    application.cancel()
                    await asyncio.gather(application, return_exceptions=True)
                    if kind == "websocket":
                        await send({"type": "websocket.close", "code": 1008})
                    elif started:
                        await send({"type": "http.response.body", "body": b"", "more_body": False})
                    else:
                        await JSONResponse({"detail": "Доступ ограничен сетевым правилом"}, 403)(scope, receive, send)
            finally:
                for task in (application, watcher):
                    task.cancel()
                await asyncio.gather(application, watcher, return_exceptions=True)
            return
        await self.app(scope, receive, send)
