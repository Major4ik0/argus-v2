# -*- coding: utf-8 -*-
import os
import time
import shutil
import socket
import asyncio
from typing import Any, Dict, List

import asyncpg

from ..core.time_format import iso_timestamp, time_snapshot
from ..core.config import settings
from .camera import camera_service
from .pg_event_bus import ensure_worker_status_table


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _probe_tcp_sync(host: str, port: int, timeout: float = 1.5) -> Dict[str, Any]:
    clean_host = (host or "").strip()
    if not clean_host:
        return {
            "status": "unconfigured",
            "reachable": False,
            "server": "",
            "port": port,
            "latency_ms": None,
            "error": "Сервер AD/LDAP не указан",
        }

    t0 = time.perf_counter()
    try:
        with socket.create_connection((clean_host, port), timeout=timeout):
            latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)
            return {
                "status": "online",
                "reachable": True,
                "server": clean_host,
                "port": port,
                "latency_ms": latency_ms,
                "error": None,
            }
    except Exception as exc:
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 1)
        return {
            "status": "offline",
            "reachable": False,
            "server": clean_host,
            "port": port,
            "latency_ms": latency_ms,
            "error": str(exc).strip() or type(exc).__name__,
        }


def get_server_disk_status(path: str = BASE_DIR) -> Dict[str, Any]:
    try:
        usage = shutil.disk_usage(path)
        total_gb = round(usage.total / (1024 ** 3), 2)
        used_gb = round(usage.used / (1024 ** 3), 2)
        free_gb = round(usage.free / (1024 ** 3), 2)
        used_pct = round((usage.used / usage.total) * 100.0, 1) if usage.total else 0.0
        free_pct = round(100.0 - used_pct, 1)
        status = "critical" if free_pct < 10.0 else ("warning" if free_pct < 20.0 else "ok")
        return {
            "status": status,
            "path": path,
            "total_gb": total_gb,
            "used_gb": used_gb,
            "free_gb": free_gb,
            "used_pct": used_pct,
            "free_pct": free_pct,
        }
    except Exception as exc:
        return {
            "status": "unknown",
            "path": path,
            "total_gb": 0.0,
            "used_gb": 0.0,
            "free_gb": 0.0,
            "used_pct": 0.0,
            "free_pct": 0.0,
            "error": str(exc),
        }


def get_recent_error_logs(limit: int = 40) -> List[Dict[str, Any]]:
    try:
        from ..api.v1.logs import log_buffer
        entries = list(log_buffer)
    except Exception:
        return []

    filtered = [
        item for item in entries
        if str(item.get("level", "")).upper() in ("ERROR", "CRITICAL", "WARNING")
    ]
    return list(reversed(filtered[-limit:]))


async def build_health_status(conn: asyncpg.Connection) -> Dict[str, Any]:
    """Комплексная диагностика подсистем АРГУС для вкладки «Мониторинг»."""
    # 1. Проверка AD/LDAP (TCP :389)
    ad_probe_task = asyncio.create_task(asyncio.to_thread(_probe_tcp_sync, settings.ad_server, 389, 1.5))

    # 2. Проверка PostgreSQL
    db_t0 = time.perf_counter()
    db_ok = False
    db_error = None
    db_latency_ms = None
    try:
        await conn.fetchval("SELECT 1;")
        db_ok = True
        db_latency_ms = round((time.perf_counter() - db_t0) * 1000.0, 1)
    except Exception as exc:
        db_error = str(exc)

    # 3. Время последней синхронизации со СПО / импорта Excel
    last_spo_sync_at = None
    last_spo_sync_type = None
    last_spo_sync_actor = None
    last_excel_import_at = None
    last_excel_filename = None

    try:
        audit_row = await conn.fetchrow(
            """
            SELECT created_at, action_type, actor_username, details_json
            FROM public.argus_audit_log
            WHERE action_type IN ('SYNC_EXECUTE', 'EXCEL_IMPORT')
            ORDER BY created_at DESC
            LIMIT 1;
            """
        )
        if audit_row and audit_row["created_at"]:
            last_spo_sync_at = iso_timestamp(audit_row["created_at"])
            last_spo_sync_type = audit_row["action_type"]
            last_spo_sync_actor = audit_row["actor_username"]
    except Exception:
        pass

    try:
        batch_row = await conn.fetchrow(
            """
            SELECT created_at, filename, actor_username, status
            FROM public.argus_import_batches
            WHERE status = 'applied'
            ORDER BY created_at DESC
            LIMIT 1;
            """
        )
        if batch_row and batch_row["created_at"]:
            last_excel_import_at = iso_timestamp(batch_row["created_at"])
            last_excel_filename = batch_row["filename"]
            if last_spo_sync_at is None:
                last_spo_sync_at = last_excel_import_at
                last_spo_sync_type = "EXCEL_IMPORT"
                last_spo_sync_actor = batch_row["actor_username"]
    except Exception:
        pass

    # 4. Статус камеры / RTSP и Vision Worker
    vision_mode = os.environ.get("VISION_MODE", "embedded").strip().lower()
    worker_row = None
    if vision_mode == "worker":
        try:
            await ensure_worker_status_table(conn)
            worker_row = await conn.fetchrow(
                """
                SELECT worker_name, is_active, is_running, camera_connected,
                       camera_error, camera_source, recognition_threshold, detector_model,
                       recognizer_model, enrolled_teachers_count, active_teacher_id, updated_at,
                       EXTRACT(EPOCH FROM (NOW() - updated_at)) AS age_seconds
                FROM public.argus_worker_status
                WHERE worker_name = 'vision_worker';
                """
            )
        except Exception:
            worker_row = None

    if vision_mode == "worker" and worker_row:
        age_sec = float(worker_row["age_seconds"] or 9999.0)
        worker_alive = age_sec <= 15.0
        cam_source = str(worker_row["camera_source"] or "0")
        cam_connected = bool(worker_row["camera_connected"]) and worker_alive
        cam_error = worker_row["camera_error"] or (None if worker_alive else f"Воркер не отвечает ({int(age_sec)}с)")
        camera_info = {
            "mode": "worker",
            "worker_alive": worker_alive,
            "worker_pid": None,
            "heartbeat_age_sec": round(age_sec, 1),
            "is_active": bool(worker_row["is_active"]),
            "is_running": bool(worker_row["is_running"]) and worker_alive,
            "camera_connected": cam_connected,
            "camera_source": cam_source,
            "is_rtsp": cam_source.lower().startswith(("rtsp://", "http://", "https://")),
            "camera_error": cam_error,
            "detector_model": worker_row["detector_model"] or "InsightFace SCRFD",
            "recognizer_model": worker_row["recognizer_model"] or "InsightFace ArcFace",
            "enrolled_teachers_count": int(worker_row["enrolled_teachers_count"] or 0),
            "ws_active_clients": len(camera_service.ws_manager.active_connections),
        }
    else:
        cam_source = str(camera_service.camera_source or "0")
        camera_info = {
            "mode": vision_mode,
            "worker_alive": camera_service._running,
            "worker_pid": os.getpid(),
            "heartbeat_age_sec": 0.0,
            "is_active": bool(camera_service.is_active),
            "is_running": bool(camera_service._running),
            "camera_connected": bool(getattr(camera_service, "_camera_connected", False)),
            "camera_source": cam_source,
            "is_rtsp": cam_source.lower().startswith(("rtsp://", "http://", "https://")),
            "camera_error": getattr(camera_service, "_last_camera_error", None),
            "detector_model": getattr(camera_service, "detector_model_name", "InsightFace SCRFD"),
            "recognizer_model": getattr(camera_service, "recognizer_model_name", "InsightFace ArcFace"),
            "enrolled_teachers_count": len(camera_service.known_teachers),
            "ws_active_clients": len(camera_service.ws_manager.active_connections),
        }

    ad_status = await ad_probe_task
    ad_status["domain"] = settings.ad_domain
    ad_status["auth_mode"] = "ldap_only"
    ad_status["app_env"] = settings.env_mode

    disk_info = get_server_disk_status(BASE_DIR)
    recent_errors = get_recent_error_logs(limit=40)
    errors_only_count = sum(1 for item in recent_errors if str(item.get("level", "")).upper() in ("ERROR", "CRITICAL"))

    clock = time_snapshot()
    try:
        clock["postgres_timezone"] = await conn.fetchval("SHOW TimeZone")
    except Exception:
        clock["postgres_timezone"] = "unavailable"

    overall_ok = db_ok and (disk_info.get("status") != "critical")

    return {
        "status": "healthy" if overall_ok else "degraded",
        "timestamp": clock["utc"],
        "clock": clock,
        "app_env": settings.env_mode,
        "ad_ldap": ad_status,
        "database": {
            "status": "connected" if db_ok else "error",
            "host": settings.DB_HOST,
            "port": settings.DB_PORT,
            "db_name": settings.DB_NAME,
            "latency_ms": db_latency_ms,
            "error": db_error,
        },
        "camera_rtsp": camera_info,
        "spo_sync": {
            "source_db_enabled": bool(settings.SOURCE_DB_ENABLED),
            "source_db_host": settings.SOURCE_DB_HOST,
            "last_sync_at": last_spo_sync_at,
            "last_sync_type": last_spo_sync_type,
            "last_sync_actor": last_spo_sync_actor,
            "last_excel_import_at": last_excel_import_at,
            "last_excel_filename": last_excel_filename,
        },
        "disk": disk_info,
        "recent_errors": recent_errors,
        "errors_count": errors_only_count,
        "warnings_count": len(recent_errors) - errors_only_count,
    }
