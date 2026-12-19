from datetime import datetime, timedelta, timezone
from typing import Literal

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from ...core.time_format import ARGUS_TIMEZONE, local_iso_timestamp, wall_time_to_utc
from ...core.database import get_db_connection
from ...game_permissions import require_game_supervisor
from ...services.ad_auth import _extract_short_username
from ...services.game_restrictions import parse_ip_target

router = APIRouter(dependencies=[Depends(require_game_supervisor)], include_in_schema=False)


class RuleInput(BaseModel):
    kind: Literal["all", "ip", "user"]
    target: str = Field(default="", max_length=210)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=43200)


class RuleState(BaseModel):
    enabled: bool


def serialize(row) -> dict:
    def wall_time(value):
        return local_iso_timestamp(value) if value is not None else None

    now = datetime.now(timezone.utc)
    if not row["enabled"]:
        state = "disabled"
    elif row["ends_at"] is not None and row["ends_at"] <= now:
        state = "expired"
    elif row["starts_at"] > now:
        state = "scheduled"
    else:
        state = "active"
    return {
        "id": row["id"], "kind": row["kind"], "target": row["target"], "enabled": row["enabled"],
        "starts_at": wall_time(row["starts_at"]), "ends_at": wall_time(row["ends_at"]), "state": state,
    }


def same_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if request.headers.get("sec-fetch-site") not in (None, "same-origin") or (
        origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}"
    ):
        raise HTTPException(403, "Запрос должен исходить из АРГУСа")


async def rule_values(conn, body: RuleInput):
    target = body.target.strip()
    lower = upper = None
    if body.kind == "ip":
        try:
            target, lower, upper = parse_ip_target(target)
        except ValueError as exc:
            raise HTTPException(422, "Укажите IP, подсеть CIDR или диапазон от первого адреса до последнего") from exc
    elif body.kind == "user":
        target = _extract_short_username(target).lower()
        if not target or not await conn.fetchval(
            "SELECT EXISTS(SELECT 1 FROM public.argus_users WHERE lower(username) = $1)", target,
        ):
            raise HTTPException(422, "Выберите существующего пользователя АРГУСа")
    else:
        target = ""
    try:
        starts_at = wall_time_to_utc(body.starts_at) if body.starts_at else datetime.now(timezone.utc)
        ends_at = wall_time_to_utc(body.ends_at) if body.ends_at else None
    except ValueError as exc:
        raise HTTPException(422, "Выбранное местное время не существует в часовом поясе АРГУСа") from exc
    if body.duration_minutes is not None and body.ends_at is not None:
        raise HTTPException(422, "Укажите срок или время окончания")
    if body.duration_minutes is not None:
        ends_at = starts_at + timedelta(minutes=body.duration_minutes)
    if ends_at is None and body.kind != "ip":
        raise HTTPException(422, "Укажите время окончания запрета")
    if ends_at is not None and (ends_at <= starts_at or ends_at <= datetime.now(timezone.utc)):
        raise HTTPException(422, "Окончание должно быть позже начала и текущего времени")
    return body.kind, target, lower, upper, starts_at, ends_at


@router.get("")
async def list_rules(
    conn: asyncpg.Connection = Depends(get_db_connection),
    username: str | None = Query(None, max_length=100),
):
    rows = await conn.fetch("""
        SELECT * FROM public.argus_game_restrictions
        WHERE network_scope IS NULL AND ($1::text IS NULL OR (
            kind = 'user' AND target = $1 AND enabled AND starts_at <= NOW()
            AND (ends_at IS NULL OR ends_at > NOW())
        ))
        ORDER BY enabled DESC, starts_at DESC, id DESC
        """, username.strip().lower() if username is not None else None)
    now = datetime.now(timezone.utc)
    return {
        "server_now": local_iso_timestamp(now),
        "timezone": ARGUS_TIMEZONE,
        "server_now_iso": now.isoformat(),
        "rules": [serialize(row) for row in rows],
    }


@router.post("", dependencies=[Depends(same_origin)], status_code=201)
async def add_rule(body: RuleInput, conn: asyncpg.Connection = Depends(get_db_connection)):
    row = await conn.fetchrow("""
        INSERT INTO public.argus_game_restrictions (kind, target, ip_from, ip_to, starts_at, ends_at)
        VALUES ($1, $2, $3::text::inet, $4::text::inet, $5, $6) RETURNING *;
    """, *await rule_values(conn, body))
    return serialize(row)


@router.put("/{rule_id}", dependencies=[Depends(same_origin)])
async def edit_rule(rule_id: int, body: RuleInput, conn: asyncpg.Connection = Depends(get_db_connection)):
    row = await conn.fetchrow("""
        UPDATE public.argus_game_restrictions SET kind=$1, target=$2, ip_from=$3::text::inet,
            ip_to=$4::text::inet, starts_at=$5, ends_at=$6 WHERE id=$7 AND network_scope IS NULL RETURNING *;
    """, *await rule_values(conn, body), rule_id)
    if row is None:
        raise HTTPException(404, "Запрет не найден")
    return serialize(row)


@router.patch("/{rule_id}", dependencies=[Depends(same_origin)])
async def set_enabled(rule_id: int, body: RuleState, conn: asyncpg.Connection = Depends(get_db_connection)):
    row = await conn.fetchrow("""
        UPDATE public.argus_game_restrictions SET enabled=$2 WHERE id=$1 AND network_scope IS NULL RETURNING *;
    """, rule_id, body.enabled)
    if row is None:
        raise HTTPException(404, "Запрет не найден")
    return serialize(row)


@router.delete("/{rule_id}", dependencies=[Depends(same_origin)], status_code=204)
async def delete_rule(rule_id: int, conn: asyncpg.Connection = Depends(get_db_connection)):
    if await conn.execute("DELETE FROM public.argus_game_restrictions WHERE id=$1 AND network_scope IS NULL", rule_id) == "DELETE 0":
        raise HTTPException(404, "Запрет не найден")
