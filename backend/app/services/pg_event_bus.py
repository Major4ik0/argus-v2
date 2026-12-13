# backend/app/services/pg_event_bus.py
# -*- coding: utf-8 -*-
import asyncio
import json
import logging
from typing import Any, Awaitable, Callable, Dict, Optional

import asyncpg

from ..core.config import settings
from .live_access import CHANNEL as CHANNEL_ACCESS, invalidate, invalidate_all

logger = logging.getLogger("argus.event_bus")

CHANNEL_VISION_EVENTS = "argus_vision_events"
CHANNEL_BIOMETRICS_SYNC = "argus_biometrics_sync"
CHANNEL_SETTINGS_SYNC = "argus_settings_sync"


async def ensure_worker_status_table(conn: asyncpg.Connection) -> None:
    await conn.execute(
        """
        CREATE TABLE IF NOT EXISTS public.argus_worker_status (
            worker_name VARCHAR(64) PRIMARY KEY,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            is_running BOOLEAN NOT NULL DEFAULT FALSE,
            camera_connected BOOLEAN NOT NULL DEFAULT FALSE,
            camera_error TEXT,
            camera_source TEXT,
            recognition_threshold REAL DEFAULT 0.48,
            enrolled_teachers_count INTEGER DEFAULT 0,
            active_teacher_id INTEGER,
            journal_camera_running BOOLEAN NOT NULL DEFAULT FALSE,
            detector_model TEXT,
            recognizer_model TEXT,
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        """
    )


async def publish_pg_notify(
    conn_or_pool: Any,
    channel: str,
    payload: Dict[str, Any],
) -> bool:
    """Публикует JSON-сообщение через PostgreSQL NOTIFY."""
    if conn_or_pool is None:
        return False
    msg = json.dumps(payload, ensure_ascii=False, default=str)
    try:
        if isinstance(conn_or_pool, asyncpg.pool.Pool):
            async with conn_or_pool.acquire() as conn:
                await conn.execute("SELECT pg_notify($1, $2);", channel, msg)
        elif conn_or_pool.is_in_transaction():
            # A failed best-effort notification must not abort the caller's transaction.
            async with conn_or_pool.transaction():
                await conn_or_pool.execute("SELECT pg_notify($1, $2);", channel, msg)
        else:
            await conn_or_pool.execute("SELECT pg_notify($1, $2);", channel, msg)
        return True
    except Exception as exc:
        logger.debug("Ошибка pg_notify(%s): %s", channel, exc)
        return False


async def broadcast_cluster_event(
    payload: Dict[str, Any],
    *,
    conn: Optional[asyncpg.Connection] = None,
    channel: str = CHANNEL_SETTINGS_SYNC,
) -> None:
    """
    Рассылает WS-событие всем локальным клиентам текущего воркера и дублирует его
    через PostgreSQL NOTIFY другим Uvicorn-воркерам и vision-worker.
    """
    if conn is not None and conn.is_in_transaction():
        # LISTEN receives this event only after commit, including in the current worker.
        await publish_pg_notify(conn, channel, payload)
        return

    try:
        from .camera import camera_service
        await camera_service.ws_manager.broadcast(payload)
    except Exception:
        pass

    target = conn
    if target is None:
        from ..core import database as db_mod
        target = db_mod.pool
    if target is not None:
        await publish_pg_notify(target, channel, payload)


class PgEventBusListener:
    """
    Фоновый слушатель PostgreSQL LISTEN/NOTIFY для API-воркера.
    Принимает события распознавания лиц от vision_worker и события синхронизации настроек/биометрии.
    """

    def __init__(
        self,
        *,
        on_vision_event: Optional[Callable[[Dict[str, Any]], Awaitable[None]]] = None,
        on_biometrics_sync: Optional[Callable[[Dict[str, Any]], Awaitable[None]]] = None,
        on_settings_sync: Optional[Callable[[Dict[str, Any]], Awaitable[None]]] = None,
    ) -> None:
        self.on_vision_event = on_vision_event
        self.on_biometrics_sync = on_biometrics_sync
        self.on_settings_sync = on_settings_sync
        self._stop_event = asyncio.Event()
        self._ready_event = asyncio.Event()
        self._task: Optional[asyncio.Task] = None
        self._conn: Optional[asyncpg.Connection] = None

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._stop_event.clear()
            self._ready_event.clear()
            self._task = asyncio.create_task(self._run_loop())

    async def wait_ready(self, timeout: float = 5.0) -> bool:
        try:
            await asyncio.wait_for(self._ready_event.wait(), timeout=timeout)
            return True
        except asyncio.TimeoutError:
            return False

    async def stop(self) -> None:
        self._stop_event.set()
        if self._conn is not None:
            try:
                await self._conn.close()
            except Exception:
                pass
            self._conn = None
        if self._task is not None:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            except Exception:
                pass
            self._task = None

    def _handle_notification(self, _conn, _pid, channel: str, raw_payload: str) -> None:
        try:
            data = json.loads(raw_payload) if raw_payload else {}
        except Exception:
            data = {}
        if not isinstance(data, dict):
            return

        if channel == CHANNEL_ACCESS:
            asyncio.create_task(self._notify_access(data))
        elif channel == CHANNEL_VISION_EVENTS and self.on_vision_event:
            asyncio.create_task(self.on_vision_event(data))
        elif channel == CHANNEL_BIOMETRICS_SYNC and self.on_biometrics_sync:
            asyncio.create_task(self.on_biometrics_sync(data))
        elif channel == CHANNEL_SETTINGS_SYNC and self.on_settings_sync:
            asyncio.create_task(self.on_settings_sync(data))

    async def _notify_access(self, data):
        try:
            await invalidate(data)
        except Exception:
            invalidate_all()
            logger.warning("Не удалось обработать обновление полномочий")

    async def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            conn: Optional[asyncpg.Connection] = None
            try:
                conn = await asyncpg.connect(
                    host=settings.DB_HOST,
                    port=settings.DB_PORT,
                    user=settings.DB_USER,
                    password=settings.DB_PASSWORD,
                    database=settings.DB_NAME,
                    timeout=5.0,
                )
                self._conn = conn
                await ensure_worker_status_table(conn)
                await conn.add_listener(CHANNEL_VISION_EVENTS, self._handle_notification)
                await conn.add_listener(CHANNEL_BIOMETRICS_SYNC, self._handle_notification)
                await conn.add_listener(CHANNEL_SETTINGS_SYNC, self._handle_notification)
                await conn.add_listener(CHANNEL_ACCESS, self._handle_notification)
                invalidate_all()
                self._ready_event.set()
                logger.info(
                    "PgEventBusListener подключен к каналам %s, %s, %s",
                    CHANNEL_VISION_EVENTS,
                    CHANNEL_BIOMETRICS_SYNC,
                    CHANNEL_SETTINGS_SYNC,
                )
                while not self._stop_event.is_set() and not conn.is_closed():
                    try:
                        await asyncio.wait_for(self._stop_event.wait(), timeout=15.0)
                    except asyncio.TimeoutError:
                        await conn.fetchval("SELECT 1;")
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.warning("PgEventBusListener переподключается после ошибки: %s", exc)
                await asyncio.sleep(3.0)
            finally:
                if conn is not None:
                    try:
                        await conn.close()
                    except Exception:
                        pass
                    if self._conn is conn:
                        self._conn = None
