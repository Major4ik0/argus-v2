# backend/app/services/audit_service.py
# -*- coding: utf-8 -*-
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import asyncpg
from fastapi import Request

logger = logging.getLogger("argus.audit")

VALID_LEVELS = ("info", "warning", "error")

_ERROR_ACTION_MARKERS = (
    "FAILED",
    "ERROR",
    "UNAVAILABLE",
    "SIGNAL_LOST",
    "DENIED",
    "LOCKED",
)

_WARNING_ACTION_MARKERS = (
    "DELETE",
    "ROLLBACK",
    "TRUNCATE",
    "DROP",
    "RELOAD",
    "SECURITY",
)


def infer_audit_level(action_type: str, explicit_level: Optional[str] = None) -> str:
    if explicit_level and explicit_level.strip().lower() in VALID_LEVELS:
        return explicit_level.strip().lower()
    upper = (action_type or "").upper()
    if any(m in upper for m in _ERROR_ACTION_MARKERS):
        return "error"
    if any(m in upper for m in _WARNING_ACTION_MARKERS):
        return "warning"
    return "info"


def extract_client_ip(request: Optional[Request]) -> str:
    if request is None:
        return ""
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    real_ip = request.headers.get("X-Real-IP", "").strip()
    if real_ip:
        return real_ip[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return ""


async def ensure_audit_table(conn: asyncpg.Connection) -> None:
    await conn.execute(
        """
        CREATE TABLE IF NOT EXISTS public.argus_audit_log (
            id BIGSERIAL PRIMARY KEY,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            actor_username VARCHAR(100) NOT NULL DEFAULT 'anonymous',
            actor_role VARCHAR(32) NOT NULL DEFAULT 'guest',
            ip_address VARCHAR(64) NOT NULL DEFAULT '',
            action_type VARCHAR(64) NOT NULL,
            entity_type VARCHAR(64) NOT NULL,
            entity_id VARCHAR(128) NOT NULL DEFAULT '',
            level VARCHAR(16) NOT NULL DEFAULT 'info',
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        );

        ALTER TABLE public.argus_audit_log
            ADD COLUMN IF NOT EXISTS level VARCHAR(16) NOT NULL DEFAULT 'info';

        CREATE INDEX IF NOT EXISTS idx_argus_audit_created_at
            ON public.argus_audit_log (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_actor
            ON public.argus_audit_log (actor_username);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_action
            ON public.argus_audit_log (action_type);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_level
            ON public.argus_audit_log (level);
        """
    )


class AuditService:
    """Сервис записи и выборки событий журнала аудита в public.argus_audit_log."""

    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    async def record(
        self,
        *,
        action_type: str,
        entity_type: str,
        entity_id: Any = "",
        actor_username: str = "system",
        actor_role: str = "system",
        ip_address: str = "",
        level: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        resolved_level = infer_audit_level(action_type, level)
        try:
            await self.conn.execute(
                """
                INSERT INTO public.argus_audit_log (
                    actor_username, actor_role, ip_address,
                    action_type, entity_type, entity_id, level, details_json
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb);
                """,
                (actor_username or "anonymous")[:100],
                (actor_role or "guest")[:32],
                (ip_address or "")[:64],
                action_type[:64],
                entity_type[:64],
                str(entity_id if entity_id is not None else "")[:128],
                resolved_level,
                json.dumps(details or {}, ensure_ascii=False, default=str),
            )
        except Exception as exc:
            logger.warning("Не удалось записать событие аудита (%s): %s", action_type, exc)

    async def query_logs(
        self,
        *,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        username: Optional[str] = None,
        action_type: Optional[str] = None,
        entity_type: Optional[str] = None,
        level: Optional[str] = None,
        page: int = 1,
        limit: int = 50,
    ) -> Dict[str, Any]:
        clauses: List[str] = []
        params: List[Any] = []
        idx = 1

        if date_from and date_from.strip():
            clauses.append(f"a.created_at::date >= ${idx}::date")
            params.append(date_from.strip())
            idx += 1
        if date_to and date_to.strip():
            clauses.append(f"a.created_at::date <= ${idx}::date")
            params.append(date_to.strip())
            idx += 1
        if username and username.strip():
            clauses.append(
                f"(LOWER(a.actor_username) LIKE ${idx} OR LOWER(COALESCE(u.full_name, '')) LIKE ${idx})"
            )
            params.append(f"%{username.strip().lower()}%")
            idx += 1
        if action_type and action_type.strip():
            clauses.append(f"a.action_type = ${idx}")
            params.append(action_type.strip())
            idx += 1
        if entity_type and entity_type.strip():
            clauses.append(f"a.entity_type = ${idx}")
            params.append(entity_type.strip())
            idx += 1
        if level and level.strip().lower() in VALID_LEVELS:
            clauses.append(f"LOWER(COALESCE(a.level, 'info')) = ${idx}")
            params.append(level.strip().lower())
            idx += 1

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        total = await self.conn.fetchval(
            f"""
            SELECT COUNT(*)
            FROM public.argus_audit_log a
            LEFT JOIN public.argus_users u ON LOWER(u.username) = LOWER(a.actor_username)
            {where_sql};
            """,
            *params,
        ) or 0

        offset = (max(1, page) - 1) * limit
        rows = await self.conn.fetch(
            f"""
            SELECT a.id, a.created_at, a.actor_username, a.actor_role, a.ip_address,
                   a.action_type, a.entity_type, a.entity_id,
                   COALESCE(a.level, 'info') AS level,
                   a.details_json,
                   COALESCE(u.full_name, '') AS actor_full_name
            FROM public.argus_audit_log a
            LEFT JOIN public.argus_users u ON LOWER(u.username) = LOWER(a.actor_username)
            {where_sql}
            ORDER BY a.created_at DESC, a.id DESC
            LIMIT ${idx} OFFSET ${idx + 1};
            """,
            *params,
            limit,
            offset,
        )

        action_rows = await self.conn.fetch(
            "SELECT DISTINCT action_type FROM public.argus_audit_log ORDER BY action_type;"
        )
        actor_rows = await self.conn.fetch(
            "SELECT DISTINCT actor_username FROM public.argus_audit_log ORDER BY actor_username;"
        )

        items = []
        for r in rows:
            raw_details = r["details_json"]
            if isinstance(raw_details, str):
                try:
                    raw_details = json.loads(raw_details)
                except Exception:
                    raw_details = {"raw": raw_details}
            items.append({
                "id": r["id"],
                "created_at": r["created_at"].strftime("%Y-%m-%d %H:%M:%S") if r["created_at"] else "",
                "actor_username": r["actor_username"],
                "actor_full_name": r["actor_full_name"] or r["actor_username"],
                "actor_role": r["actor_role"],
                "ip_address": r["ip_address"],
                "action_type": r["action_type"],
                "entity_type": r["entity_type"],
                "entity_id": r["entity_id"],
                "level": infer_audit_level(r["action_type"], r["level"]),
                "details": raw_details if isinstance(raw_details, dict) else {},
            })

        total_pages = max(1, (total + limit - 1) // limit) if limit > 0 else 1
        return {
            "items": items,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
            "action_types": [r["action_type"] for r in action_rows],
            "actors": [r["actor_username"] for r in actor_rows],
            "levels": list(VALID_LEVELS),
        }

    async def query_missed_errors(
        self,
        since: Optional[datetime] = None,
        limit: int = 20,
    ) -> List[Dict[str, Any]]:
        cutoff = since or (datetime.now(timezone.utc) - timedelta(hours=24))
        rows = await self.conn.fetch(
            """
            SELECT a.id, a.created_at, a.actor_username, a.actor_role,
                   a.action_type, a.entity_type, a.entity_id,
                   COALESCE(a.level, 'info') AS level, a.details_json,
                   COALESCE(u.full_name, '') AS actor_full_name
            FROM public.argus_audit_log a
            LEFT JOIN public.argus_users u ON LOWER(u.username) = LOWER(a.actor_username)
            WHERE a.created_at > $1
              AND (
                  LOWER(COALESCE(a.level, 'info')) IN ('error', 'warning')
                  AND (
                      LOWER(COALESCE(a.level, 'info')) = 'error'
                      OR a.entity_type IN ('camera', 'database_config', 'sync')
                  )
              )
            ORDER BY a.created_at DESC, a.id DESC
            LIMIT $2;
            """,
            cutoff,
            limit,
        )
        items: List[Dict[str, Any]] = []
        for r in rows:
            raw_details = r["details_json"]
            if isinstance(raw_details, str):
                try:
                    raw_details = json.loads(raw_details)
                except Exception:
                    raw_details = {"raw": raw_details}
            items.append({
                "id": r["id"],
                "created_at": r["created_at"].strftime("%Y-%m-%d %H:%M:%S") if r["created_at"] else "",
                "actor_username": r["actor_username"],
                "actor_full_name": r["actor_full_name"] or r["actor_username"],
                "actor_role": r["actor_role"],
                "action_type": r["action_type"],
                "entity_type": r["entity_type"],
                "entity_id": r["entity_id"],
                "level": infer_audit_level(r["action_type"], r["level"]),
                "details": raw_details if isinstance(raw_details, dict) else {},
            })
        return items


async def log_audit_event(
    conn: asyncpg.Connection,
    *,
    action_type: str,
    entity_type: str,
    entity_id: Any = "",
    request: Optional[Request] = None,
    actor: Optional[Any] = None,
    actor_username: Optional[str] = None,
    actor_role: Optional[str] = None,
    level: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
) -> None:
    resolved_user = actor_username or (getattr(actor, "username", None) if actor else None) or "anonymous"
    resolved_role = actor_role or (getattr(actor, "role", None) if actor else None) or "guest"
    resolved_ip = (getattr(actor, "ip_address", None) if actor else None) or extract_client_ip(request)
    await AuditService(conn).record(
        action_type=action_type,
        entity_type=entity_type,
        entity_id=entity_id,
        actor_username=resolved_user,
        actor_role=resolved_role,
        ip_address=resolved_ip,
        level=level,
        details=details,
    )
