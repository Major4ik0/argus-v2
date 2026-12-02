# backend/app/services/audit_service.py
# -*- coding: utf-8 -*-
import json
import logging
from typing import Any, Dict, List, Optional

import asyncpg
from fastapi import Request

logger = logging.getLogger("argus.audit")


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
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        );

        CREATE INDEX IF NOT EXISTS idx_argus_audit_created_at
            ON public.argus_audit_log (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_actor
            ON public.argus_audit_log (actor_username);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_action
            ON public.argus_audit_log (action_type);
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
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        try:
            await self.conn.execute(
                """
                INSERT INTO public.argus_audit_log (
                    actor_username, actor_role, ip_address,
                    action_type, entity_type, entity_id, details_json
                ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb);
                """,
                (actor_username or "anonymous")[:100],
                (actor_role or "guest")[:32],
                (ip_address or "")[:64],
                action_type[:64],
                entity_type[:64],
                str(entity_id if entity_id is not None else "")[:128],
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
        page: int = 1,
        limit: int = 50,
    ) -> Dict[str, Any]:
        clauses: List[str] = []
        params: List[Any] = []
        idx = 1

        if date_from and date_from.strip():
            clauses.append(f"created_at::date >= ${idx}::date")
            params.append(date_from.strip())
            idx += 1
        if date_to and date_to.strip():
            clauses.append(f"created_at::date <= ${idx}::date")
            params.append(date_to.strip())
            idx += 1
        if username and username.strip():
            clauses.append(f"LOWER(actor_username) LIKE ${idx}")
            params.append(f"%{username.strip().lower()}%")
            idx += 1
        if action_type and action_type.strip():
            clauses.append(f"action_type = ${idx}")
            params.append(action_type.strip())
            idx += 1
        if entity_type and entity_type.strip():
            clauses.append(f"entity_type = ${idx}")
            params.append(entity_type.strip())
            idx += 1

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        total = await self.conn.fetchval(
            f"SELECT COUNT(*) FROM public.argus_audit_log {where_sql};",
            *params,
        ) or 0

        offset = (max(1, page) - 1) * limit
        rows = await self.conn.fetch(
            f"""
            SELECT id, created_at, actor_username, actor_role, ip_address,
                   action_type, entity_type, entity_id, details_json
            FROM public.argus_audit_log
            {where_sql}
            ORDER BY created_at DESC, id DESC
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
                "actor_role": r["actor_role"],
                "ip_address": r["ip_address"],
                "action_type": r["action_type"],
                "entity_type": r["entity_type"],
                "entity_id": r["entity_id"],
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
        }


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
        details=details,
    )
