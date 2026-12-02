# backend/app/workers/vision_worker.py
# -*- coding: utf-8 -*-
"""
Изолированный воркер видеоаналитики АРГУС (InsightFace + OpenCV + journal_cam).
Запускается отдельно от HTTP API:
  python -m app.workers.vision_worker

Взаимодействует с масштабируемым HTTP/WebSocket API через PostgreSQL LISTEN/NOTIFY
и обновляет общий статус / кадры превью без дублирования захвата камеры.
"""
import asyncio
import logging
import os
import signal
import sys

from ..core import database as db_mod
from ..core.config import settings
from ..repositories.kiosk import KioskRepository
from ..services.audit_service import ensure_audit_table, log_audit_event
from ..services.camera import camera_service
from ..services.pg_event_bus import (
    CHANNEL_SETTINGS_SYNC,
    CHANNEL_VISION_EVENTS,
    PgEventBusListener,
    ensure_worker_status_table,
    publish_pg_notify,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("argus.vision_worker")


async def run_vision_worker() -> None:
    settings.enforce_environment_policy(raise_on_error=True)
    settings.log_startup_summary(logger)

    await db_mod.init_db_pool()
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop_event.set)
        except NotImplementedError:
            pass

    # Публикация событий распознавания через PostgreSQL NOTIFY в сторону API-воркеров
    def _publish_vision_event(payload: dict) -> None:
        async def _send():
            if db_mod.pool:
                await publish_pg_notify(db_mod.pool, CHANNEL_VISION_EVENTS, payload)

        try:
            asyncio.run_coroutine_threadsafe(_send(), loop)
        except Exception as exc:
            logger.debug("Ошибка отправки события видеоаналитики: %s", exc)

    def _db_log_callback(teacher_id: int, confidence: float) -> None:
        async def _log():
            try:
                if db_mod.pool:
                    async with db_mod.pool.acquire() as conn:
                        await KioskRepository(conn).log_recognition(teacher_id, confidence)
            except Exception as exc:
                logger.warning("Ошибка записи визита в БД: %s", exc)

        asyncio.run_coroutine_threadsafe(_log(), loop)

    def _camera_error_callback(event_type: str, detail: str) -> None:
        async def _log_err():
            try:
                if db_mod.pool:
                    async with db_mod.pool.acquire() as conn:
                        await ensure_audit_table(conn)
                        await log_audit_event(
                            conn,
                            actor_username="vision_worker",
                            actor_role="system",
                            action_type=event_type,
                            entity_type="camera",
                            entity_id=str(camera_service.camera_source),
                            level="error",
                            details={"message": detail, "camera_source": str(camera_service.camera_source)},
                        )
            except Exception as exc:
                logger.debug("Ошибка записи сбоя камеры в аудит: %s", exc)

        asyncio.run_coroutine_threadsafe(_log_err(), loop)

    camera_service.ws_manager.set_loop(loop)
    camera_service.set_event_publisher(_publish_vision_event)
    camera_service.set_log_callback(_db_log_callback)
    camera_service.set_error_callback(_camera_error_callback)

    if db_mod.pool:
        async with db_mod.pool.acquire() as conn:
            await ensure_worker_status_table(conn)
            cfg = await KioskRepository(conn).get_settings()
        await camera_service.load_biometrics_from_db(db_mod.pool)
        camera_service.start(
            camera_source=str(cfg.get("camera_source", "0")),
            threshold=float(cfg.get("recognition_threshold", 0.48)),
            idle_timeout=int(cfg.get("idle_timeout", 6)),
            is_active=bool(cfg.get("is_active", True)),
            flip_horizontal=bool(cfg.get("camera_flip", True)),
        )
    else:
        camera_service.start()

    # Опциональное управление камерой электронного журнала в том же воркере видеоаналитики
    journal_cam = None
    if os.environ.get("VISION_JOURNAL_ENABLED", "true").strip().lower() in ("1", "true", "yes"):
        try:
            from ..journal.main import cam as j_cam
            journal_cam = j_cam
            logger.info("Камера электронного журнала подключена к воркеру видеоаналитики.")
        except Exception as exc:
            logger.info("Камера электронного журнала не активирована в воркере: %s", exc)

    async def _on_biometrics_sync(_payload: dict) -> None:
        if db_mod.pool:
            logger.info("Получен NOTIFY argus_biometrics_sync — перезагружаю эмбеддинги.")
            await camera_service.load_biometrics_from_db(db_mod.pool)

    async def _on_settings_sync(payload: dict) -> None:
        if payload.get("event") == "SETTINGS_UPDATED" and isinstance(payload.get("settings"), dict):
            s = payload["settings"]
            next_source = str(s.get("camera_source", camera_service.camera_source)).strip()
            next_threshold = float(s.get("recognition_threshold", camera_service.recognition_threshold))
            next_idle = int(s.get("idle_timeout", camera_service.idle_timeout))
            next_active = bool(s.get("is_active", camera_service.is_active))
            next_flip = bool(s.get("camera_mirror", s.get("camera_flip", camera_service.flip_horizontal)))

            source_changed = next_source != str(camera_service.camera_source).strip()
            active_changed = next_active != bool(camera_service.is_active)

            if source_changed or active_changed:
                logger.info("Получен NOTIFY argus_settings_sync — перезапуск видеозахвата (%s, active=%s).", next_source, next_active)
                camera_service.start(
                    camera_source=next_source,
                    threshold=next_threshold,
                    idle_timeout=next_idle,
                    is_active=next_active,
                    flip_horizontal=next_flip,
                )
            else:
                camera_service.recognition_threshold = next_threshold
                camera_service.idle_timeout = next_idle
                camera_service.set_flip_horizontal(next_flip)

    listener = PgEventBusListener(
        on_biometrics_sync=_on_biometrics_sync,
        on_settings_sync=_on_settings_sync,
    )
    listener.start()

    async def _shared_frame_publisher_loop() -> None:
        while not stop_event.is_set():
            try:
                await asyncio.to_thread(camera_service.write_shared_frames)
            except Exception as exc:
                logger.debug("Shared frame publish error: %s", exc)
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=0.065)
            except asyncio.TimeoutError:
                pass

    async def _heartbeat_loop() -> None:
        while not stop_event.is_set():
            try:
                if db_mod.pool:
                    async with db_mod.pool.acquire() as conn:
                        await conn.execute(
                            """
                            INSERT INTO public.argus_worker_status (
                                worker_name, is_active, is_running, camera_connected,
                                camera_error, camera_source, recognition_threshold,
                                enrolled_teachers_count, active_teacher_id,
                                journal_camera_running, detector_model, recognizer_model, updated_at
                            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
                            ON CONFLICT (worker_name) DO UPDATE SET
                                is_active = EXCLUDED.is_active,
                                is_running = EXCLUDED.is_running,
                                camera_connected = EXCLUDED.camera_connected,
                                camera_error = EXCLUDED.camera_error,
                                camera_source = EXCLUDED.camera_source,
                                recognition_threshold = EXCLUDED.recognition_threshold,
                                enrolled_teachers_count = EXCLUDED.enrolled_teachers_count,
                                active_teacher_id = EXCLUDED.active_teacher_id,
                                journal_camera_running = EXCLUDED.journal_camera_running,
                                detector_model = EXCLUDED.detector_model,
                                recognizer_model = EXCLUDED.recognizer_model,
                                updated_at = NOW();
                            """,
                            "vision_worker",
                            bool(camera_service.is_active),
                            bool(camera_service._running),
                            bool(getattr(camera_service, "_camera_connected", False)),
                            getattr(camera_service, "_last_camera_error", None),
                            str(camera_service.camera_source),
                            float(camera_service.recognition_threshold),
                            len(camera_service.known_teachers),
                            camera_service._active_teacher_id,
                            bool(getattr(journal_cam, "running", False)) if journal_cam else False,
                            getattr(camera_service, "detector_model_name", "InsightFace SCRFD (det_10g.onnx)"),
                            getattr(camera_service, "recognizer_model_name", "InsightFace ArcFace (w600k_r50.onnx)"),
                        )
            except Exception as exc:
                logger.debug("Heartbeat vision_worker error: %s", exc)
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=2.0)
            except asyncio.TimeoutError:
                pass

    frame_pub_task = asyncio.create_task(_shared_frame_publisher_loop())
    hb_task = asyncio.create_task(_heartbeat_loop())
    logger.info("Воркер видеоаналитики АРГУС запущен.")
    await stop_event.wait()

    frame_pub_task.cancel()
    hb_task.cancel()
    await listener.stop()
    if journal_cam is not None:
        try:
            journal_cam.stop_threads()
        except Exception:
            pass
    camera_service.stop()
    await db_mod.close_db_pool()
    logger.info("Воркер видеоаналитики АРГУС остановлен.")


def main() -> None:
    try:
        asyncio.run(run_vision_worker())
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
