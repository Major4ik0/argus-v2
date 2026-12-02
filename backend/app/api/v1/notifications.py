# backend/app/api/v1/notifications.py
# -*- coding: utf-8 -*-
from typing import Optional

import asyncpg
from fastapi import APIRouter, Depends

from ...core.database import get_db_connection
from ...core.security import AuthenticatedUser, require_auth
from ...services.notification_service import (
    list_notifications_for_user,
    mark_notifications_read,
)

router = APIRouter()


@router.get("/", summary="Персональные уведомления об изменениях расписания текущего пользователя")
async def get_my_notifications(
    limit: int = 30,
    actor: AuthenticatedUser = Depends(require_auth),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await list_notifications_for_user(
        conn,
        username=actor.username,
        full_name=actor.full_name,
        limit=limit,
    )


@router.post("/read", summary="Отметить уведомления прочитанными")
async def mark_read(
    notification_id: Optional[int] = None,
    actor: AuthenticatedUser = Depends(require_auth),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    updated = await mark_notifications_read(
        conn,
        username=actor.username,
        full_name=actor.full_name,
        notification_id=notification_id,
    )
    return {"success": True, "updated": updated}
