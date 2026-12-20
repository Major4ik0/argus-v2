import os
from pathlib import Path
import sys
import json
import logging
import asyncio
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
import asyncpg
from starlette.responses import RedirectResponse

from .core.time_format import time_snapshot
from .core.config import settings
from .core import database as db_module
from .core.database import init_db_pool, close_db_pool, db_connection, get_db_connection
from .core.security import AuthenticatedUser, require_permission
from .api.v1.router import api_router
from .api.v1.logs import setup_log_broadcaster
from .api.v1.admin import (
    get_admin_health_status,
    authorize_monitoring,
    ARGUS_SESSION_COOKIE,
)
from .services.admin_service import AdminService
from .services.camera import camera_service as face_recognition_service
from .repositories.kiosk import KioskRepository
from .game_hub import router as game_hub_router
from .services.session_manager import session_maintenance
from .services.browser_access import BrowserWriteGuard
from .services.network_policy import NetworkMiddleware, network_maintenance, policy as network_policy
from . import game_manager, game_metrics
from .cs import router as cs_router, cs_lifespan
from .tavern import router as tavern_router, tavern_lifespan

logger = logging.getLogger("argus.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Проверка политики безопасности окружения и логирование приоритетов конфигурации
    settings.enforce_environment_policy(raise_on_error=True)
    settings.log_startup_summary(logger)

    # Действия при старте
    try:
        await init_db_pool()
    except Exception as e:
        print(f"[PostgreSQL] Ошибка при старте пула БД: {e}")
    app.state.db_pool = db_module.pool

    # Инициализация шины событий PostgreSQL LISTEN/NOTIFY и режима видеоаналитики
    loop = asyncio.get_running_loop()
    face_recognition_service.ws_manager.set_loop(loop)
    setup_log_broadcaster(loop)

    vision_mode = os.environ.get("VISION_MODE", "embedded").strip().lower()

    async def _on_vision_event(payload: dict) -> None:
        if payload.get("event") == "TEACHER_DETECTED":
            face_recognition_service._active_teacher_id = payload.get("teacher_id")
        elif payload.get("event") == "TIMEOUT_EXPIRED":
            face_recognition_service._active_teacher_id = None
        await face_recognition_service.ws_manager.broadcast(payload)

    async def _on_biometrics_sync(_payload: dict) -> None:
        active_pool = getattr(app.state, "db_pool", None) or db_module.pool
        if active_pool:
            await face_recognition_service.load_biometrics_from_db(active_pool)

    async def _on_settings_sync(payload: dict) -> None:
        if isinstance(payload.get("settings"), dict):
            cam_src = payload["settings"].get("camera_source")
            if cam_src is not None:
                face_recognition_service.camera_source = str(cam_src).strip()
        await face_recognition_service.ws_manager.broadcast(payload)

    from .services.pg_event_bus import PgEventBusListener
    event_bus_listener = PgEventBusListener(
        on_vision_event=_on_vision_event,
        on_biometrics_sync=_on_biometrics_sync,
        on_settings_sync=_on_settings_sync,
    )
    app.state.event_bus_listener = event_bus_listener
    event_bus_listener.start()

    def db_log_callback(teacher_id: int, confidence: float):
        async def _log():
            try:
                active_pool = getattr(app.state, "db_pool", None) or db_module.pool
                if active_pool:
                    async with active_pool.acquire() as conn:
                        repo = KioskRepository(conn)
                        await repo.log_recognition(teacher_id, confidence)
            except Exception as e:
                print(f"Ошибка логирования подхода: {e}")
        asyncio.run_coroutine_threadsafe(_log(), loop)

    def _camera_error_callback(event_type: str, detail: str) -> None:
        async def _log_err():
            try:
                active_pool = getattr(app.state, "db_pool", None) or db_module.pool
                if active_pool:
                    async with active_pool.acquire() as conn:
                        from .services.audit_service import ensure_audit_table, log_audit_event
                        await ensure_audit_table(conn)
                        await log_audit_event(
                            conn,
                            actor_username="vision_embedded",
                            actor_role="system",
                            action_type=event_type,
                            entity_type="camera",
                            entity_id="Vision",
                            level="error",
                            details={"message": detail, "camera_source": "Vision"},
                        )
            except Exception as exc:
                logger.debug("Ошибка записи сбоя камеры в аудит: %s", exc)

        asyncio.run_coroutine_threadsafe(_log_err(), loop)

    face_recognition_service.set_log_callback(db_log_callback)
    face_recognition_service.set_error_callback(_camera_error_callback)

    async def start_configured_vision(active_pool):
        if len(face_recognition_service.known_face_encodings) == 0:
            await face_recognition_service.load_biometrics_from_db(active_pool)

        async with active_pool.acquire() as conn:
            camera = await KioskRepository(conn).get_settings()
        if vision_mode == "embedded":
            face_recognition_service.start(
                camera_source=str(camera.get("camera_source", "0")),
                threshold=float(camera.get("recognition_threshold", 0.48)),
                idle_timeout=int(camera.get("idle_timeout", 6)),
                is_active=bool(camera.get("is_active", True)),
                flip_horizontal=bool(camera.get("camera_flip", True)),
            )
        else:
            face_recognition_service.camera_source = str(camera.get("camera_source", "0")).strip()
            face_recognition_service.video_source = face_recognition_service.camera_source
            logger.info("Режим VISION_MODE=%s: захват камеры вынесен в отдельный воркер vision_worker.", vision_mode)

    async def start_vision_when_ready(active_pool):
        try:
            while active_pool is None:
                await asyncio.sleep(5)
                active_pool = await init_db_pool()
            await start_configured_vision(active_pool)
        except Exception:
            logger.exception("Не удалось загрузить сохранённые настройки видеоаналитики киоска")

    pending_vision = None
    if db_module.pool is None:
        logging.getLogger("uvicorn.error").warning(
            "Запуск камеры отложен до готовности схемы PostgreSQL и загрузки настроек"
        )
        pending_vision = asyncio.create_task(start_vision_when_ready(None))
    else:
        await start_vision_when_ready(db_module.pool)

    try:
        async with game_metrics.lifespan(), tavern_lifespan(app), cs_lifespan(app), session_maintenance(), network_maintenance():
            if vision_mode == "embedded":
                from .journal.main import cam as journal_cam
                if journal_cam.known_face_names:
                    await asyncio.to_thread(journal_cam.ensure_started)
            yield
    finally:
        if pending_vision is not None:
            pending_vision.cancel()
            await asyncio.gather(pending_vision, return_exceptions=True)

    # Действия при остановке
    await event_bus_listener.stop()
    if vision_mode == "embedded":
        try:
            from .journal.main import cam as journal_cam
            await asyncio.to_thread(journal_cam.stop_threads)
        except Exception:
            pass
        await asyncio.to_thread(face_recognition_service.stop)
    await close_db_pool()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=(Path(__file__).resolve().parents[2] / "VERSION").read_text().strip(),
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Монтирование директории загруженных фото (с резервным чтением из PostgreSQL при переносе образа)
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "uploads"))
os.makedirs(os.path.join(UPLOAD_DIR, "teachers"), exist_ok=True)
os.makedirs(os.path.join(UPLOAD_DIR, "photos"), exist_ok=True)


@app.get("/uploads/teachers/{filename:path}", include_in_schema=False)
@app.get("/api/v1/uploads/teachers/{filename:path}", include_in_schema=False)
async def serve_teacher_upload_with_db_fallback(
    filename: str,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    from fastapi.responses import Response
    safe_name = os.path.basename(filename)
    if not safe_name or safe_name != filename or safe_name in (".", "..") or "\\" in filename:
        raise HTTPException(404)
    headers = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}
    teachers_dir = os.path.join(UPLOAD_DIR, "teachers")
    local_path = os.path.join(teachers_dir, safe_name)
    if os.path.islink(local_path):
        raise HTTPException(404)
    if os.path.isfile(local_path):
        return FileResponse(local_path, headers=headers)

    row = await conn.fetchrow(
        """
        SELECT photo_data, COALESCE(content_type, 'image/jpeg') AS content_type
        FROM public.teacher_photos
        WHERE photo_data IS NOT NULL
          AND (file_path = $1 OR right(file_path, length($2) + 1) = '/' || $2 OR file_path = $2)
        ORDER BY is_primary DESC, created_at DESC
        LIMIT 1;
        """,
        f"/api/v1/uploads/teachers/{safe_name}",
        safe_name,
    )
    if row and row["photo_data"]:
        raw = bytes(row["photo_data"])
        return Response(content=raw, headers=headers, media_type=row["content_type"])

    tb_row = await conn.fetchrow(
        """
        SELECT photo_data
        FROM public.teacher_biometrics
        WHERE photo_data IS NOT NULL AND (photo_path = $1 OR right(photo_path, length($1) + 1) = '/' || $1)
        LIMIT 1;
        """,
        safe_name,
    )
    if tb_row and tb_row["photo_data"]:
        raw = bytes(tb_row["photo_data"])
        return Response(content=raw, headers=headers, media_type="image/jpeg")

    return JSONResponse({"detail": "Файл не найден"}, status_code=404)




# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключение роутера API v1
@app.get(settings.API_V1_STR + "/time")
async def server_time():
    return JSONResponse({**time_snapshot(), "version": app.version}, headers={"Cache-Control": "no-store"})


app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(game_hub_router)
app.include_router(game_manager.router)
app.include_router(cs_router)
app.include_router(tavern_router)

class KafedraAccessMiddleware:
    """ASGI-прослойка контроля доступа к модулю «Личный состав» (/kafedra) по праву can_view_kafedra."""

    def __init__(self, wrapped_app) -> None:
        self.app = wrapped_app

    @staticmethod
    def _extract_cookie(scope, name: str) -> Optional[str]:
        for k, v in scope.get("headers", []):
            if k.lower() == b"cookie":
                for part in v.decode("latin1").split(";"):
                    if "=" in part:
                        ck, cv = part.strip().split("=", 1)
                        if ck == name:
                            return cv.strip()
        return None

    @staticmethod
    async def _send_forbidden(scope, receive, send, detail: str) -> None:
        resp = JSONResponse({"detail": detail}, status_code=403)
        resp.delete_cookie("kafedra_session", path="/kafedra/")
        await resp(scope, receive, send)

    async def __call__(self, scope, receive, send) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "")
        if not path.startswith("/kafedra/api"):
            await self.app(scope, receive, send)
            return

        if path in ("/kafedra/api/auth/mode", "/kafedra/api/auth/logout"):
            await self.app(scope, receive, send)
            return

        async def argus_account(*, token=None, username=None):
            async with db_connection() as conn:
                service = AdminService(conn)
                login = await service.resolve_session(token) if token else username
                user = await service.get_user_by_username(login) if login else None
                return user if user and user["is_active"] and user["permissions"].get("can_view_kafedra") else None

        argus_cookie = self._extract_cookie(scope, ARGUS_SESSION_COOKIE)
        if argus_cookie and not await argus_account(token=argus_cookie):
            await self._send_forbidden(scope, receive, send, "Доступ к разделу «Личный состав» отозван")
            return

        if scope.get("method") == "POST" and path in ("/kafedra/api/auth/argus", "/kafedra/api/auth/login"):
            chunks = []
            more = True
            while more:
                msg = await receive()
                chunks.append(msg.get("body", b""))
                more = msg.get("more_body", False)
            raw_body = b"".join(chunks)

            try:
                payload = json.loads(raw_body.decode("utf-8")) if raw_body else {}
            except Exception:
                payload = {}

            if isinstance(payload, dict):
                if path == "/kafedra/api/auth/argus":
                    tok = argus_cookie
                    if not tok or not await argus_account(token=tok):
                        await self._send_forbidden(
                            scope,
                            receive,
                            send,
                            "Доступ к разделу «Личный состав» отозван",
                        )
                        return
                elif path == "/kafedra/api/auth/login":
                    login_name = str(payload.get("login", "")).strip()
                    if login_name and not await argus_account(username=login_name):
                        await self._send_forbidden(
                            scope,
                            receive,
                            send,
                            f"Доступ к разделу «Личный состав» запрещен для учетной записи «{login_name}»",
                        )
                        return

            sent = False

            async def replay_receive():
                nonlocal sent
                if not sent:
                    sent = True
                    return {"type": "http.request", "body": raw_body, "more_body": False}
                return await receive()

            await self.app(scope, replay_receive, send)
            return

        await self.app(scope, receive, send)


# Приложение 12 кафедры (папка kafedra/): адрес /kafedra, вход по кнопке в меню пользователя
kafedra_backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "kafedra", "backend"))
if os.path.exists(kafedra_backend_path) and kafedra_backend_path not in sys.path:
    sys.path.insert(0, kafedra_backend_path)

try:
    from kafedra.integration.argus import attach as attach_kafedra  # noqa: E402
    attach_kafedra(app)
    app.add_middleware(KafedraAccessMiddleware)
except Exception as e:
    logger.warning(f"Модуль кафедры не подключен: {e}")

# Электронный журнал посещаемости (VisionAttend): адрес /journal
try:
    from .journal import journal_app
    app.mount("/journal", journal_app)
except Exception as e:
    logger.warning(f"Модуль электронного журнала не подключен: {e}")


app.add_middleware(game_metrics.PortalPriority)
app.add_middleware(BrowserWriteGuard)
app.add_middleware(NetworkMiddleware)

# Монтирование статики React для офлайн Docker-образа
STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static_dist")


def frontend_file(relative_path: str) -> str:
    static_root = os.path.realpath(STATIC_DIR)
    file_path = os.path.realpath(os.path.join(static_root, relative_path))
    if os.path.commonpath((static_root, file_path)) != static_root:
        raise HTTPException(status_code=404, detail="Файл не найден")
    return file_path


@app.get("/", include_in_schema=False)
async def root():
    """Перенаправление с корня на React-приложение (в Docker) или Swagger /docs (в разработке)."""
    index = frontend_file("index.html")
    if os.path.isfile(index):
        return FileResponse(index)
    return RedirectResponse(url="/docs")


@app.get(f"{settings.API_V1_STR}/health", tags=["Системные"])
async def health_check():
    """Готовность подключения и служебной схемы."""
    status, payload = await db_module.readiness()
    if status == 200 and not network_policy.ready:
        status = 503
        payload.update(status="unavailable", network="not_ready")
    return JSONResponse(payload, status_code=status, headers={"Cache-Control": "no-store"})


@app.get("/api/admin/health-status", tags=["admin"], summary="Мониторинг состояния служб АРГУС")
async def api_admin_health_status_alias(
    actor: AuthenticatedUser = Depends(authorize_monitoring),
):
    return await get_admin_health_status(actor=actor)


if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=frontend_file("assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_react_app(full_path: str):
        file_path = frontend_file(full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        index = frontend_file("index.html")
        if not os.path.isfile(index):
            raise HTTPException(status_code=404, detail="Файл не найден")
        return FileResponse(index)
