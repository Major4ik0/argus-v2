"""Network Manager endpoints backed by the common restriction ledger."""
import asyncio
import hashlib
import json
from datetime import datetime, timezone
from typing import Literal

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from ...core.database import get_db_connection
from ...core.security import extract_argus_token, require_permission
from ...services.admin_service import AdminService, token_digest
from ...services.game_restrictions import parse_address
from ...services.network_policy import LOCK, address_of, audit, describe, network_of, policy, read_rules, refresh_lock
from ...services.secure_approval import consume
from ...services.session_manager import CONTACT_TIMEOUT, tabs
from .game_restrictions import same_origin

router = APIRouter()
view = require_permission("tab_network")
manage = require_permission("can_manage_network")
Scope = Literal["all", "journal", "kafedra", "games"]
VALID_SESSION = """
    SELECT s.public_id, s.username, u.full_name, coalesce(s.last_ip, s.login_ip) AS address, s.created_at
    FROM public.argus_sessions s
    JOIN public.argus_users u ON lower(u.username)=lower(s.username) AND u.is_active
    WHERE s.expires_at > now()
"""

TABLES = {
    "subnets": ("public.argus_named_networks", "name || ' ' || prefix::text || ' ' || unit", "name"),
    "rules": ("public.argus_game_restrictions", "target || ' ' || reason", "target"),
    "history": ("public.argus_audit_log", "action_type || ' ' || actor_username", "action_type"),
}


class SubnetInput(BaseModel):
    name: str = Field(min_length=1, max_length=120, pattern=r"\S")
    cidr: str = Field(max_length=100)
    description: str = Field(default="", max_length=600)
    unit: str = Field(default="", max_length=120)
    enabled: bool = True


class RuleInput(BaseModel):
    target: str = Field(max_length=100)
    scope: Scope
    reason: str = Field(min_length=1, max_length=600, pattern=r"\S")
    enabled: bool = True
    ends_at: datetime | None = None


class ApplyRule(RuleInput):
    revision: str = Field(pattern=r"^[a-f0-9]{64}$")
    approval: str | None = Field(default=None, max_length=64)


def normalize(value):
    try:
        return network_of(value)
    except ValueError as exc:
        raise HTTPException(422, "Укажите допустимый IP-адрес или CIDR") from exc


@router.get("/calculate")
async def calculate(target: str = Query(max_length=100), ip: str = Query("", max_length=100), actor=Depends(view)):
    network = normalize(target)
    try:
        address = parse_address(ip.strip()) if ip else None
    except ValueError as exc:
        raise HTTPException(422, "Укажите допустимый IP-адрес узла") from exc
    return describe(network, address)


@router.get("/overview")
async def overview(actor=Depends(view), conn=Depends(get_db_connection)):
    return dict(await conn.fetchrow("""
        SELECT (SELECT count(*) FROM public.argus_named_networks) AS subnets,
               (SELECT count(*) FROM public.argus_game_restrictions WHERE network_scope IS NOT NULL
                   AND enabled AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())) AS rules,
               (SELECT count(*) FROM public.argus_sessions WHERE expires_at > now()
                   AND coalesce(last_ip, login_ip) IS NOT NULL) AS connections
    """))


@router.get("/connections")
async def connections(
    cidr: str = Query("", max_length=100), search: str = Query("", max_length=100),
    size: int = Query(25, ge=10, le=100), page: int = Query(1, ge=1, le=10000),
    direction: Literal["asc", "desc"] = "desc", actor=Depends(view), conn=Depends(get_db_connection),
):
    where = """
        WHERE address IS NOT NULL AND ($1::text IS NULL OR address <<= $1::text::cidr)
          AND ($2 = '' OR strpos(lower(username || ' ' || full_name || ' ' || host(address)), lower($2)) > 0)
    """
    query = "WITH known AS (" + VALID_SESSION + ") SELECT"
    args = (str(normalize(cidr)) if cidr else None, search.strip())
    async with conn.transaction(isolation="repeatable_read", readonly=True):
        total = await conn.fetchval(query + " count(*) FROM known " + where, *args)
        rows = await conn.fetch(query + " *, host(address) AS ip FROM known " + where
                                + f" ORDER BY created_at {direction}, public_id LIMIT $3 OFFSET $4",
                                *args, size, (page - 1) * size)
    return {"total": total, "items": [{key: value for key, value in row.items() if key != "address"} for row in rows]}


@router.get("/tables/{section}")
async def table(
    section: Literal["subnets", "rules", "history"],
    search: str = Query("", max_length=100), status: Literal["", "enabled", "disabled", "expired"] = "",
    scope: Literal["", "all", "journal", "kafedra", "games"] = "",
    order: Literal["name", "date"] = "date", direction: Literal["asc", "desc"] = "desc",
    size: int = Query(25, ge=10, le=100), page: int = Query(1, ge=1, le=10000),
    actor=Depends(view), conn=Depends(get_db_connection),
):
    table_name, searchable, name = TABLES[section]
    fields = "*"
    condition = "TRUE"
    values = [search.strip()]
    if section == "rules":
        condition = """network_scope IS NOT NULL AND ($2 = '' OR network_scope = $2)
            AND ($3 = '' OR ($3 = 'enabled' AND enabled AND (ends_at IS NULL OR ends_at > now()))
                 OR ($3 = 'disabled' AND NOT enabled) OR ($3 = 'expired' AND ends_at <= now()))"""
        values.extend((scope, status))
    elif section == "history":
        condition = "entity_type IN ('network_rule', 'named_network')"
        fields = "id, actor_username, action_type, entity_id, created_at, details_json AS details"
    else:
        condition = "($2 = '' OR ($2 = 'enabled' AND enabled) OR ($2 = 'disabled' AND NOT enabled))"
        values.append(status)
    where = f" WHERE {condition} AND ($1 = '' OR strpos(lower({searchable}), lower($1)) > 0)"
    ordering = name if order == "name" else "created_at"
    limit = len(values) + 1
    async with conn.transaction(isolation="repeatable_read", readonly=True):
        total = await conn.fetchval(f"SELECT count(*) FROM {table_name}" + where, *values)
        rows = await conn.fetch(f"SELECT {fields} FROM {table_name}" + where
                                + f" ORDER BY {ordering} {direction}, id LIMIT ${limit} OFFSET ${limit + 1}",
                                *values, size, (page - 1) * size)
    items = []
    for row in rows:
        item = dict(row)
        if section == "subnets":
            item["prefix"] = str(item["prefix"])
        if section == "history" and isinstance(item["details"], str):
            item["details"] = json.loads(item["details"])
        items.append(item)
    return {"items": items, "total": total}


async def check_actor(conn, actor, request):
    service = AdminService(conn)
    username = await service.resolve_session(extract_argus_token(request))
    current = await service.get_user_by_username(username) if username else None
    if not current or not current["is_active"] or not current["permissions"].get("can_manage_network"):
        raise HTTPException(403, "Недостаточно прав для изменения сетевых правил")
    return current


@router.post("/subnets", status_code=201, dependencies=[Depends(same_origin)])
@router.put("/subnets/{identifier}", dependencies=[Depends(same_origin)])
async def save_subnet(
    body: SubnetInput, request: Request, identifier: int | None = None,
    actor=Depends(manage), conn=Depends(get_db_connection),
):
    prefix = str(normalize(body.cidr))
    args = (body.name.strip(), prefix, body.description.strip(), body.unit.strip(), body.enabled, actor.username)
    async with conn.transaction():
        await conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
        await conn.execute(LOCK)
        await check_actor(conn, actor, request)
        try:
            if identifier is None:
                saved = await conn.fetchval("""
                    INSERT INTO public.argus_named_networks (name, prefix, description, unit, enabled, changed_by)
                    VALUES ($1, $2::text::cidr, $3, $4, $5, $6) RETURNING id
                """, *args)
            else:
                saved = await conn.fetchval("""
                    UPDATE public.argus_named_networks SET name=$1, prefix=$2::text::cidr, description=$3, unit=$4,
                        enabled=$5, changed_by=$6, updated_at=clock_timestamp() WHERE id=$7 RETURNING id
                """, *args, identifier)
        except asyncpg.UniqueViolationError as exc:
            raise HTTPException(409, "Подсеть с таким названием уже есть") from exc
        if saved is None:
            raise HTTPException(404, "Подсеть не найдена")
        await audit(conn, "NETWORK_SUBNET_UPDATED" if identifier else "NETWORK_SUBNET_CREATED",
                    actor.username, saved, {"name": args[0], "prefix": prefix}, role=actor.role, entity="named_network")
    return {"id": saved}


@router.delete("/subnets/{identifier}", dependencies=[Depends(same_origin)])
async def delete_subnet(identifier: int, request: Request, actor=Depends(manage), conn=Depends(get_db_connection)):
    async with conn.transaction():
        await conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
        await conn.execute(LOCK)
        await check_actor(conn, actor, request)
        row = await conn.fetchrow("DELETE FROM public.argus_named_networks WHERE id=$1 RETURNING name, prefix", identifier)
        if not row:
            raise HTTPException(404, "Подсеть не найдена")
        await audit(conn, "NETWORK_SUBNET_DELETED", actor.username, identifier, {
            "name": row["name"], "prefix": str(row["prefix"]),
        }, role=actor.role, entity="named_network")
    return {"deleted": True}


def live_ids(network):

    cutoff = asyncio.get_running_loop().time() - CONTACT_TIMEOUT
    return list({tab.session_id for tab in tabs
                 if tab.ip and tab.contact > cutoff and parse_address(tab.ip) in network})


async def preview(conn, body, request, identifier):
    network = normalize(body.target)
    if body.ends_at is not None and (body.ends_at.utcoffset() is None or
            ((body.enabled or identifier is None) and body.ends_at <= datetime.now(timezone.utc))):
        raise HTTPException(422, "Укажите будущее время окончания с часовым поясом")
    ends = body.ends_at.astimezone(timezone.utc) if body.ends_at else None
    previous = None
    if identifier is not None:
        previous = await conn.fetchrow("""
            SELECT network_scope, target, updated_at FROM public.argus_game_restrictions
            WHERE id=$1 AND network_scope IS NOT NULL
        """, identifier)
        if previous is None:
            raise HTTPException(404, "Правило не найдено")
    intersections = await conn.fetch("""
        SELECT id, target, coalesce(network_scope, 'games') AS scope, count(*) OVER () AS total
        FROM public.argus_game_restrictions
        WHERE kind='ip' AND enabled AND (ends_at IS NULL OR ends_at > now())
          AND ($1::bigint IS NULL OR id<>$1)
          AND family(ip_from) = family($2::text::inet) AND ip_from <= $3::text::inet AND ip_to >= $2::text::inet
          AND ($4='all' OR network_scope='all' OR coalesce(network_scope,'games')=$4)
        ORDER BY id LIMIT 20
    """, identifier, str(network.network_address), str(network.broadcast_address), body.scope)
    affected = await conn.fetchval("""
        SELECT count(*) FROM public.argus_sessions
        WHERE expires_at > now() AND (coalesce(last_ip, login_ip) <<= $1::text::cidr OR public_id=ANY($2::uuid[]))
    """, str(network), live_ids(network))
    address = address_of(request.scope.get("client"))
    own = address is not None and address in network
    current_token = extract_argus_token(request)
    if current_token and not own and body.scope == "all":
        own = bool(await conn.fetchval("""
            SELECT coalesce(last_ip, login_ip) <<= $2::text::cidr OR public_id=ANY($3::uuid[])
            FROM public.argus_sessions WHERE token_hash=$1
        """, token_digest(current_token), str(network), live_ids(network)))

    def critical(scope, prefix):
        return scope == "all" or prefix.prefixlen <= (24 if prefix.version == 4 else 64)

    needs_code = critical(body.scope, network) or bool(previous and critical(
        previous["network_scope"], normalize(previous["target"]),
    ))
    snapshot = {
        "id": identifier, "target": str(network), "scope": body.scope, "reason": body.reason.strip(),
        "enabled": body.enabled, "ends_at": ends.isoformat() if ends else None,
        "previous": previous["updated_at"].isoformat() if previous else None,
        "overlaps": [(row["id"], row["target"], row["scope"]) for row in intersections],
        "total_overlaps": intersections[0]["total"] if intersections else 0,
    }
    revision = hashlib.sha256(json.dumps(snapshot, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return {
        **describe(network), "scope": body.scope, "affected": affected,
        "overlaps": [{key: row[key] for key in ("id", "target", "scope")} for row in intersections],
        "total_overlaps": intersections[0]["total"] if intersections else 0,
        "own_ip": own, "self_block": own and body.enabled and body.scope == "all",
        "approval_required": needs_code, "revision": revision,
    }, ends


@router.post("/rules/preview", dependencies=[Depends(same_origin)])
async def preview_rule(
    body: RuleInput, request: Request, identifier: int | None = None,
    actor=Depends(manage), conn=Depends(get_db_connection),
):
    result, _ = await preview(conn, body, request, identifier)
    return result


@router.post("/rules/apply", dependencies=[Depends(same_origin)])
async def apply_rule(
    body: ApplyRule, request: Request, identifier: int | None = None,
    actor=Depends(manage), conn=Depends(get_db_connection),
):
    approved = True
    revoked = 0
    async with refresh_lock:
        async with conn.transaction():
            await conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
            await conn.execute(LOCK)
            current = await check_actor(conn, actor, request)
            result, ends = await preview(conn, body, request, identifier)
            if result["revision"] != body.revision:
                raise HTTPException(409, "Правило изменилось. Повторите предпросмотр")
            if result["self_block"]:
                raise HTTPException(409, "Правило заблокирует текущее административное подключение")
            if result["approval_required"]:
                approved = current["role"] == "root" and await consume(
                    conn, body.approval, current["username"], "network_change", "network",
                    {"revision": result["revision"]},
                )
            if not approved:
                await audit(conn, "NETWORK_RULE_APPROVAL_DECLINED", current["username"], identifier or "",
                            {"target": result["cidr"], "scope": body.scope, "reason": body.reason.strip(),
                             "approval_result": "declined", "revoked_sessions": 0}, role=current["role"])
            else:
                args = (result["cidr"], result["first"], result["last"], body.scope,
                        body.reason.strip(), body.enabled, ends, current["username"])
                if identifier is None:
                    saved = await conn.fetchval("""
                        INSERT INTO public.argus_game_restrictions
                            (kind, target, ip_from, ip_to, network_scope, reason, enabled, starts_at, ends_at, changed_by)
                        VALUES ('ip', $1, $2::text::inet, $3::text::inet, $4, $5, $6, now(), $7, $8) RETURNING id
                    """, *args)
                else:
                    saved = await conn.fetchval("""
                        UPDATE public.argus_game_restrictions SET target=$1, ip_from=$2::text::inet, ip_to=$3::text::inet,
                            network_scope=$4, reason=$5, enabled=$6, ends_at=CASE WHEN $6 THEN $7 ELSE ends_at END,
                            changed_by=$8, updated_at=clock_timestamp(), expiry_logged_at=NULL
                        WHERE id=$9 AND network_scope IS NOT NULL RETURNING id
                    """, *args, identifier)
                if body.enabled and body.scope == "all":
                    await conn.execute("""
                        SELECT set_config('argus.session_end', 'network_blocked', true),
                               set_config('argus.session_actor', $1, true)
                    """, current["username"])
                    revoked = int((await conn.execute("""
                        DELETE FROM public.argus_sessions WHERE expires_at > now()
                            AND (coalesce(last_ip, login_ip) <<= $1::text::cidr OR public_id=ANY($2::uuid[]))
                    """, result["cidr"], live_ids(normalize(result["cidr"])))).split()[-1])
                await audit(conn, "NETWORK_RULE_BLOCKED" if body.enabled else "NETWORK_RULE_DISABLED",
                            current["username"], saved, {
                                "target": result["cidr"], "scope": body.scope, "reason": body.reason.strip(),
                                "revoked_sessions": revoked, "approval_required": result["approval_required"],
                                "change": "updated" if identifier else "created",
                                "approval_result": "confirmed" if result["approval_required"] else "not_required",
                            }, role=current["role"])
            rows = await read_rules(conn) if approved else None
        if rows is not None:
            policy.install(rows)
    if not approved:
        raise HTTPException(403, "Требуется одноразовый код Secure Approval от ROOT")
    return {"id": saved, "revoked": revoked}


@router.get("/subnet-rules")
async def subnet_rules(cidr: str = Query(max_length=100), actor=Depends(view), conn=Depends(get_db_connection)):
    network = normalize(cidr)
    rows = await conn.fetch("""
        SELECT id, target, network_scope, count(*) OVER () AS total
        FROM public.argus_game_restrictions WHERE kind='ip' AND enabled AND starts_at<=now()
            AND (ends_at IS NULL OR ends_at>now()) AND family(ip_from)=family($1::text::inet)
            AND ip_from <= $2::text::inet AND ip_to >= $1::text::inet
        ORDER BY id LIMIT 10
    """, str(network.network_address), str(network.broadcast_address))
    return {"items": [dict(row) for row in rows], "total": rows[0]["total"] if rows else 0}
