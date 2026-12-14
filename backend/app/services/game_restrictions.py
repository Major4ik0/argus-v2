from datetime import datetime, timezone
from ipaddress import IPv6Address, ip_address, ip_network

import asyncpg
from fastapi import Request

from ..core.time_format import format_local_timestamp


async def ensure_game_restrictions(conn: asyncpg.Connection) -> None:
    from .network_policy import ensure_network_schema

    async with conn.transaction():
        await conn.execute("""
            CREATE TABLE IF NOT EXISTS public.argus_game_restrictions (
                id BIGSERIAL PRIMARY KEY,
                kind TEXT NOT NULL CHECK (kind IN ('all', 'ip', 'user')),
                target TEXT NOT NULL DEFAULT '',
                ip_from INET,
                ip_to INET,
                starts_at TIMESTAMPTZ NOT NULL,
                ends_at TIMESTAMPTZ,
                enabled BOOLEAN NOT NULL DEFAULT TRUE,
                CHECK ((kind = 'ip' AND ip_from IS NOT NULL AND ip_to IS NOT NULL)
                    OR (kind <> 'ip' AND ip_from IS NULL AND ip_to IS NULL)),
                CHECK ((ends_at IS NOT NULL AND ends_at > starts_at)
                    OR (ends_at IS NULL AND kind = 'ip'))
            );
        """)
        await ensure_network_schema(conn)


def parse_address(value: str):
    address = ip_address(value)
    if isinstance(address, IPv6Address):
        if address.scope_id is not None:
            raise ValueError("Укажите IPv6-адрес без обозначения сетевого интерфейса")
        if address.ipv4_mapped is not None:
            return address.ipv4_mapped
    return address


def parse_ip_target(value: str) -> tuple[str, str, str]:
    if "/" in value:
        network = ip_network(value, strict=False)
        lower = parse_address(str(network.network_address))
        upper = parse_address(str(network.broadcast_address))
        label = str(network)
    elif "-" in value or "–" in value or "—" in value:
        first, last = value.replace("–", "-").replace("—", "-").split("-", 1)
        lower, upper = parse_address(first.strip()), parse_address(last.strip())
        label = f"{lower} – {upper}"
    else:
        lower = upper = parse_address(value)
        label = str(lower)
    if lower.version != upper.version or lower > upper:
        raise ValueError("Укажите диапазон одного семейства IP от меньшего адреса к большему")
    return label, str(lower), str(upper)


async def active_restriction(conn: asyncpg.Connection, username: str, request: Request) -> dict | None:
    now = datetime.now(timezone.utc)
    try:
        # The ASGI server resolves any trusted proxy before exposing request.client.
        address = str(parse_address(request.client.host)) if request.client else None
    except ValueError:
        address = None
    rules = await conn.fetch("""
        SELECT starts_at, ends_at FROM public.argus_game_restrictions
        WHERE network_scope IS NULL AND enabled AND (ends_at IS NULL OR ends_at > $1)
          AND (kind = 'all' OR (kind = 'user' AND target = $2)
               OR (kind = 'ip' AND family(ip_from) = family($3::text::inet)
                   AND $3::text::inet BETWEEN ip_from AND ip_to))
        ORDER BY starts_at;
    """, now, username, address)
    until = now
    for rule in rules:
        if rule["starts_at"] > until:
            break
        if rule["ends_at"] is None:
            return {"blocked": True, "until": None, "server_now": now.isoformat()}
        until = max(until, rule["ends_at"])
    if until == now:
        return None
    return {
        "blocked": True,
        "until": until.isoformat(),
        "until_display": format_local_timestamp(until),
        "server_now": now.isoformat(),
    }
