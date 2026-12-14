"""Administrative views over ARGUS sessions and their lifecycle."""
from datetime import datetime
from ipaddress import ip_address
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel

from ...core.database import get_db_connection
from ...core.security import ARGUS_SESSION_COOKIE, extract_argus_token, require_permission
from ...services.admin_service import AdminService, ROOT_LOGINS, token_digest
from ...services.secure_approval import consume
from ...services.network_policy import network_of
from ...services.session_manager import IDLE_SECONDS, MODULES, presence

router = APIRouter()
view_sessions = require_permission("tab_sessions")
manage_sessions = require_permission("can_manage_sessions")

SESSION_ROWS = """
WITH online AS (
    SELECT * FROM unnest($1::uuid[], $2::int[]) AS t(id, tabs)
), live AS (
    SELECT s.public_id, s.username, u.full_name, u.role,
           host(s.login_ip) AS login_ip, host(s.last_ip) AS last_ip,
           s.created_at, s.expires_at, s.last_activity_at, s.client_os, s.client_browser,
           coalesce(o.tabs, 0) AS tabs,
           CASE WHEN o.tabs > 0 THEN 'online' ELSE 'offline' END AS state,
           coalesce(s.last_activity_at <= now() - make_interval(secs => $3), false) AS inactive,
           s.token_hash = $4 AS own, NULL::text AS end_reason, NULL::timestamptz AS ended_at
    FROM public.argus_sessions s
    JOIN public.argus_users u ON lower(u.username) = lower(s.username) AND u.is_active
    LEFT JOIN online o ON o.id = s.public_id
    WHERE s.expires_at > now()
), ended AS (
    SELECT h.session_id, h.username, u.full_name, u.role,
           NULL::text, NULL::text, login.happened_at, NULL::timestamptz, NULL::timestamptz,
           NULL::text, NULL::text, 0, 'ended'::text, false, false, h.event, h.happened_at
    FROM public.argus_session_history h
    LEFT JOIN public.argus_users u ON lower(u.username) = lower(h.username)
    LEFT JOIN public.argus_session_history login ON login.session_id = h.session_id AND login.event = 'login'
    WHERE h.event <> 'login' AND $5 = 'ended'
), entries AS (
    SELECT * FROM live UNION ALL SELECT * FROM ended
)
"""

FILTERS = """
WHERE ($5 = '' OR state = $5 OR ($5 = 'inactive' AND inactive))
  AND ($6 = '' OR $6 = role)
  AND ($7::uuid[] IS NULL OR public_id = ANY($7))
  AND ($8::timestamptz IS NULL OR created_at >= $8)
  AND ($9::timestamptz IS NULL OR created_at < $9)
  AND ($10::text IS NULL OR $10 = login_ip OR $10 = last_ip)
  AND ($12::text IS NULL OR coalesce(last_ip, login_ip)::inet <<= $12::text::cidr)
  AND ($11 = '' OR strpos(translate(lower(username), 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'), $11) > 0
       OR strpos(translate(lower(full_name), 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'), $11) > 0
       OR strpos(coalesce(last_ip, '') || ' ' || coalesce(login_ip, ''), $11) > 0)
"""


@router.get("")
async def list_sessions(
    request: Request,
    state: Literal["", "online", "offline", "inactive", "ended"] = "",
    role: str = Query("", max_length=32),
    module: str = Query("", max_length=40),
    since: datetime | None = None,
    until: datetime | None = None,
    ip: str = Query("", max_length=64),
    cidr: str = Query("", max_length=100),
    search: str = Query("", max_length=100),
    sort: Literal["login", "activity"] = "login",
    direction: Literal["asc", "desc"] = "desc",
    page: int = Query(1, ge=1, le=100000),
    size: int = 25,
    actor=Depends(view_sessions),
    conn=Depends(get_db_connection),
):
    if size not in (10, 25, 50, 100):
        raise HTTPException(422, "Недопустимый размер страницы")
    if module and module not in MODULES:
        raise HTTPException(422, "Неизвестный раздел")
    if any(value is not None and value.utcoffset() is None for value in (since, until)):
        raise HTTPException(422, "Укажите часовой пояс")
    try:
        normalized_ip = str(ip_address(ip)) if ip else None
        normalized_cidr = str(network_of(cidr)) if cidr else None
    except ValueError as exc:
        raise HTTPException(422, "Недопустимый IP-адрес") from exc
    connected = presence()
    token = extract_argus_token(request)
    args = (
        list(connected), [count for count, _ in connected.values()], IDLE_SECONDS, token_digest(token),
        state, role, [key for key, (_, modules) in connected.items() if module in modules] if module else None,
        since, until, normalized_ip, search.strip().lower(), normalized_cidr,
    )
    order = "created_at" if sort == "login" else "last_activity_at"
    async with conn.transaction(isolation="repeatable_read", readonly=True):
        totals = await conn.fetchrow(SESSION_ROWS + """
            SELECT count(DISTINCT username) FILTER (WHERE tabs > 0) AS online_users,
                   count(*) FILTER (WHERE tabs > 0) AS online_sessions,
                   coalesce(sum(tabs), 0)::int AS online_tabs,
                   count(*) FILTER (WHERE inactive) AS inactive_sessions,
                   count(*) AS valid_sessions
            FROM live WHERE $5::text IS NOT NULL
        """, *args[:5])
        total = await conn.fetchval(SESSION_ROWS + "SELECT count(*) FROM entries " + FILTERS, *args)
        rows = await conn.fetch(
            SESSION_ROWS + "SELECT * FROM entries " + FILTERS
            + f" ORDER BY {order} {direction} NULLS LAST, public_id LIMIT $13 OFFSET $14",
            *args, size, (page - 1) * size,
        )
    return {"items": [
        {**dict(row), "modules": sorted(connected.get(row["public_id"], (0, ()))[1])} for row in rows
    ], "total": total, "totals": dict(totals)}


@router.get("/{session_id}/history")
async def session_history(session_id: UUID, actor=Depends(view_sessions), conn=Depends(get_db_connection)):
    rows = await conn.fetch("""
        SELECT username, event, happened_at, actor FROM public.argus_session_history
        WHERE session_id = $1 ORDER BY happened_at, id
    """, session_id)
    return [dict(row) for row in rows]


class EndRequest(BaseModel):
    all_sessions: bool = False
    approval_code: str | None = None


@router.post("/{session_id}/end")
async def end_sessions(
    session_id: UUID, data: EndRequest, request: Request, response: Response,
    actor=Depends(manage_sessions), conn=Depends(get_db_connection),
):
    service = AdminService(conn)
    digest = token_digest(extract_argus_token(request))
    approved = True
    async with conn.transaction():
        await conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
        current = await service.get_user_by_username(await service.resolve_session(extract_argus_token(request)) or "")
        if not current or not current["is_active"] or not current["permissions"].get("can_manage_sessions"):
            raise HTTPException(403, "Недостаточно полномочий")
        username = await conn.fetchval("""
            SELECT lower(username) FROM public.argus_sessions WHERE public_id = $1 AND expires_at > now()
        """, session_id)
        target = await service.get_user_by_username(username, for_update=True) if username else None
        if not target:
            raise HTTPException(404, "Сессия завершена или не найдена")
        if username != current["username"]:
            try:
                await service.prepare_user_change(target, username=username, actor=current)
            except PermissionError as exc:
                raise HTTPException(403, str(exc)) from exc
            if target["role"] == "root":
                if username in ROOT_LOGINS:
                    raise HTTPException(403, "Системная учётная запись аварийного ROOT защищена")
                approved = await consume(
                    conn, data.approval_code, current["username"], "end_root_session", username,
                    {"session": "all" if data.all_sessions else str(session_id)},
                )
        if approved:
            await conn.execute("""
                SELECT set_config('argus.session_end', 'terminated', true),
                       set_config('argus.session_actor', $1, true)
            """, current["username"])
            rows = await conn.fetch("""
                DELETE FROM public.argus_sessions
                WHERE lower(username) = $1 AND ($2 OR public_id = $3)
                RETURNING (token_hash = $4) AS own
            """, username, data.all_sessions, session_id, digest)
    if not approved:
        raise HTTPException(403, "Требуется одноразовый код Secure Approval для этой операции")
    own = any(row["own"] for row in rows)
    if own:
        response.delete_cookie(ARGUS_SESSION_COOKIE, path="/")
        response.delete_cookie("journal_session", path="/journal")
        response.delete_cookie("kafedra_session", path="/kafedra/")
        response.delete_cookie("argus_tavern", path="/tavern")
    return {"ended": len(rows), "own": own}
