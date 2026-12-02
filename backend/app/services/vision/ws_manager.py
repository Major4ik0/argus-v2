# -*- coding: utf-8 -*-
import asyncio
import threading
from typing import Any, Callable, List, Optional


class KioskWebSocketManager:
    """Управление постоянными WebSocket-соединениями с экранами инфотабло."""

    def __init__(self):
        self.active_connections: List[Any] = []
        self._lock = threading.Lock()
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self._external_publisher: Optional[Callable[[dict], None]] = None

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        self.loop = loop

    def set_external_publisher(self, publisher: Optional[Callable[[dict], None]]):
        self._external_publisher = publisher

    async def connect(self, websocket: Any):
        await websocket.accept()
        with self._lock:
            self.active_connections.append(websocket)
        print(f"[Kiosk WS] Экран подключен. Активных клиентов: {len(self.active_connections)}")

    def disconnect(self, websocket: Any):
        with self._lock:
            if websocket in self.active_connections:
                self.active_connections.remove(websocket)
        print(f"[Kiosk WS] Экран отключен. Осталось клиентов: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        dead_conns = []
        with self._lock:
            conns = list(self.active_connections)

        for conn in conns:
            try:
                await conn.send_json(message)
            except Exception:
                dead_conns.append(conn)

        if dead_conns:
            with self._lock:
                for dc in dead_conns:
                    if dc in self.active_connections:
                        self.active_connections.remove(dc)

    def broadcast_from_thread(self, message: dict):
        if self._external_publisher is not None:
            try:
                self._external_publisher(message)
            except Exception:
                pass
        with self._lock:
            has_clients = bool(self.active_connections)
        if not has_clients:
            return
        if self.loop and self.loop.is_running():
            asyncio.run_coroutine_threadsafe(self.broadcast(message), self.loop)
