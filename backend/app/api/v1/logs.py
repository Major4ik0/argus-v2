# -*- coding: utf-8 -*-
import json
import logging
import re
import asyncio
import threading
from datetime import datetime, timezone
from collections import deque
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, Query, Response, WebSocket

from ...core.time_format import iso_timestamp
from ...core.security import ARGUS_SESSION_COOKIE, AuthenticatedUser, require_admin_tab
from .live_access import run_protected_socket, same_origin

router = APIRouter()

# Кольцевой буфер на 500 записей
log_buffer: deque = deque(maxlen=500)


class LogWebSocketManager:
    """Управление постоянными WebSocket-клиентами для стриминга логов в реальном времени."""

    def __init__(self, buffer: deque):
        self.active_connections: List[WebSocket] = []
        self._lock = threading.Lock()
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self.buffer = buffer

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        self.loop = loop

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        with self._lock:
            self.active_connections.append(websocket)

        # При подключении сразу отправляем последние 100 строк
        initial_logs = list(self.buffer)[-100:]
        try:
            await websocket.send_json({
                "type": "INIT_LOGS",
                "logs": initial_logs
            })
        except Exception:
            self.disconnect(websocket)

    def disconnect(self, websocket: WebSocket):
        with self._lock:
            if websocket in self.active_connections:
                self.active_connections.remove(websocket)

    def broadcast_log(self, entry: Dict[str, Any]):
        """Потокобезопасная отправка новой записи всем подключенным клиентам."""
        if not self.loop or not self.loop.is_running():
            return

        with self._lock:
            conns = list(self.active_connections)

        if not conns:
            return

        async def _send_all():
            dead = []
            msg = {"type": "NEW_LOG", "log": entry}
            for ws in conns:
                with self._lock:
                    if ws not in self.active_connections:
                        continue
                try:
                    await ws.send_json(msg)
                except Exception:
                    dead.append(ws)
            if dead:
                with self._lock:
                    for d in dead:
                        if d in self.active_connections:
                            self.active_connections.remove(d)

        asyncio.run_coroutine_threadsafe(_send_all(), self.loop)


log_ws_manager = LogWebSocketManager(log_buffer)


GAME_LOGGERS = {"game-manager", "argus.game-manager"} | {
    f"{prefix}.{module}"
    for prefix in ("app", "backend.app")
    for module in ("tavern", "cs", "game_hub", "game_manager", "game_metrics")
}


def game_record(record: logging.LogRecord) -> bool:
    # Filter before either the REST history or the WebSocket can see a row.
    if record.name in GAME_LOGGERS:
        return True
    if record.exc_info:
        traceback = record.exc_info[2]
        while traceback:
            if traceback.tb_frame.f_globals.get("__name__") in GAME_LOGGERS:
                return True
            traceback = traceback.tb_next
    if record.name.startswith(("uvicorn", "httpx", "httpcore", "fastapi")):
        message = record.getMessage()
        return any(path in message for path in (
            "/api/v1/admin/games", "/tavern", "127.0.0.1:3210/",
            "127.0.0.1:8779/", "/_manager",
        ))
    return False


class BroadcastLogHandler(logging.Handler):
    """
    Кастомный logging.Handler:
    - Записывает логи в кольцевой буфер (500 записей).
    - Транслирует каждую запись лога в реальном времени клиентам WebSocket.
    """

    def __init__(self, buffer: deque, ws_manager: LogWebSocketManager):
        super().__init__()
        self.buffer = buffer
        self.ws_manager = ws_manager

    def emit(self, record: logging.LogRecord):
        try:
            # Исключаем повторную обработку записи при propagate=True в иерархии логгеров
            if game_record(record) or getattr(record, "_argus_broadcasted", False):
                return
            setattr(record, "_argus_broadcasted", True)

            msg = RedactQueryCredentials.redact(self.format(record))
            msg = re.sub(r"(?i)((?:rtsp|https?|postgres(?:ql)?)://)[^/\s@]+@", r"\1[redacted]@", msg)
            msg = re.sub(r"(?i)((?:password|token|secret|authorization|cookie)[\x22']?\s*[:=]\s*).+", r"\1[redacted]", msg)
            entry = {
                "timestamp": iso_timestamp(datetime.fromtimestamp(record.created, timezone.utc)),
                "level": record.levelname,
                "logger": record.name,
                "message": msg,
            }
            self.buffer.append(entry)
            self.ws_manager.broadcast_log(entry)
        except Exception:
            self.handleError(record)


broadcast_log_handler = BroadcastLogHandler(log_buffer, log_ws_manager)
broadcast_log_handler.setFormatter(logging.Formatter("%(name)s: %(message)s"))


class RedactQueryCredentials(logging.Filter):
    # Credentials still accepted in legacy URL parameters must stay out of both
    # access logging and the administrative WebSocket stream.
    secret_query = re.compile(r"""([?&](?:token|auth_token|session_token|password|root_code|approval_code)=)[^&\s"']+""", re.I)

    @classmethod
    def redact(cls, value):
        return cls.secret_query.sub(lambda match: match[1] + "[redacted]", value)

    def filter(self, record):
        if isinstance(record.msg, str):
            record.msg = self.redact(record.msg)
        if isinstance(record.args, tuple):
            record.args = tuple(self.redact(argument) if isinstance(argument, str) else argument
                                for argument in record.args)
        return True


redact_query_credentials = RedactQueryCredentials()


def setup_log_broadcaster(loop: asyncio.AbstractEventLoop):
    """Регистрация обработчика логов в корневом логгере и настройка цикла событий."""
    log_ws_manager.set_loop(loop)
    root_logger = logging.getLogger()
    if broadcast_log_handler not in root_logger.handlers:
        root_logger.addHandler(broadcast_log_handler)
    # Также подключаем к логгерам uvicorn (у которых propagate=False) и argus
    for log_name in ("uvicorn", "uvicorn.error", "uvicorn.access", "argus", "fastapi"):
        l = logging.getLogger(log_name)
        l.addFilter(redact_query_credentials)
        if not l.propagate and broadcast_log_handler not in l.handlers:
            l.addHandler(broadcast_log_handler)


@router.websocket("/ws/logs")
async def logs_websocket_endpoint(
    websocket: WebSocket,
    token: Optional[str] = Query(None),
):
    tok = (websocket.cookies.get(ARGUS_SESSION_COOKIE) or "").strip() or (token or "").strip()

    if websocket.headers.get("origin") is not None and not same_origin(websocket):
        await websocket.close(code=1008)
        return

    async def serve(connection):
        await log_ws_manager.connect(connection)
        try:
            while True:
                if await connection.receive_text() == "ping":
                    await connection.send_text("pong")
        finally:
            log_ws_manager.disconnect(connection)

    await run_protected_socket(websocket, tok, "tab_logs", serve)


@router.get("/logs", summary="Получить последние записи журнала логов")
async def get_system_logs(
    response: Response,
    limit: int = Query(100, ge=1, le=500),
    actor: AuthenticatedUser = Depends(require_admin_tab("tab_logs")),
):
    """Резервный REST эндпоинт для получения логов."""
    response.headers["Cache-Control"] = "no-store"
    items = list(log_buffer)[-limit:]
    return {
        "total": len(items),
        "logs": items,
    }


@router.post("/logs/clear", summary="Очистить буфер логов")
async def clear_system_logs(
    actor: AuthenticatedUser = Depends(require_admin_tab("tab_logs")),
):
    """Очистка локального буфера логов."""
    log_buffer.clear()
    return {"success": True, "message": "Буфер логов очищен"}
