"""Portal-only supervisor and authenticated transport for Cell Arena."""

import asyncio
import hmac
import json
import logging
import os
import secrets
import sqlite3
import tempfile
import time
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from websockets.asyncio.client import unix_connect
from .. import game_manager, game_ratings, profile_api
from ..game_hub import check_management_origin
from ..tavern import require_tavern_access
from . import skins

ASSETS = Path(__file__).with_name("assets")
router = APIRouter(prefix="/tavern/cell-arena")
player = APIRouter(
    dependencies=[Depends(require_tavern_access), Depends(profile_api.identity)]
)
log = logging.getLogger(__name__)
process = None
directory = None
client = None
active = 0
last_use = 0.0
lock = asyncio.Lock()
key = secrets.token_bytes(32)


process_pid = None


async def stop():
    global process, directory, client, process_pid
    if process and process.returncode is None:
        process.terminate()
        await process.wait()
    if client:
        await client.aclose()
    if directory:
        directory.cleanup()
    process = client = directory = process_pid = None


async def service():
    global process, directory, client, last_use, process_pid
    async with lock:
        policy = game_manager.settings.arena
        if not policy.enabled or not policy.available() or game_manager.limited:
            raise HTTPException(423, "Приём игроков закрыт")
        last_use = time.monotonic()
        if process and process.returncode is None:
            return client
        await stop()
        directory = tempfile.TemporaryDirectory(prefix="argus-arena-")
        path = Path(directory.name) / "game.sock"
        try:
            process = await asyncio.create_subprocess_exec(
                "argus-cell-arena",
                env={
                    "PATH": os.defpath + ":" + os.environ.get("PATH", ""),
                    "ARENA_SOCKET": str(path),
                    "ARENA_ROOMS": str(policy.rooms),
                    "ARENA_SEATS": str(policy.seats),
                    "ARENA_PLAYERS": str(policy.players),
                    "ARENA_BOTS": str(policy.bots),
                },
            )
            for _ in range(100):
                if path.exists():
                    break
                if process.returncode is not None:
                    raise OSError()
                await asyncio.sleep(0.02)
            if not path.exists():
                raise OSError()
            client = httpx.AsyncClient(
                transport=httpx.AsyncHTTPTransport(uds=str(path)),
                base_url="http://arena",
                timeout=3,
            )
            process_pid = process.pid
            game_manager.event("arena", "Запуск")
            return client
        except OSError as exc:
            await stop()
            game_manager.event("arena", "Ошибка запуска")
            raise HTTPException(503, "Служба Cell Arena недоступна") from exc


async def monitor():
    while True:
        await asyncio.sleep(2)
        async with lock:
            p = game_manager.settings.arena
            closed = not p.enabled or not p.available()
            if process and (
                (not active and time.monotonic() - last_use >= p.idle)
                or (closed and (p.force or not active))
            ):
                await stop()
                game_manager.event("arena", "Остановка")


def initialize():
    with skins.connection():
        pass


@asynccontextmanager
async def lifespan():
    try:
        await asyncio.to_thread(initialize)
    except Exception:
        log.exception("Хранилище скинов Cell Arena недоступно")
    watcher = asyncio.create_task(monitor())
    try:
        yield
    finally:
        watcher.cancel()
        await asyncio.gather(watcher, return_exceptions=True)
        async with lock:
            await stop()


@player.get("/")
def index():
    return FileResponse(ASSETS / "arena.html")


@router.get("/asset/{name}")
def asset(name: str):
    if name not in ("arena.js", "arena.css", "skins.js"):
        raise HTTPException(404)
    return FileResponse(ASSETS / name)


class Create(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    private: bool = False


async def call(method, path, **kwargs):
    response = await (await service()).request(method, path, **kwargs)
    if response.is_error:
        raise HTTPException(
            response.status_code, "Комната недоступна или достигнут лимит"
        )
    return response.json()


@player.get("/rooms")
async def rooms():
    return await call("GET", "/rooms")


@player.post("/rooms", dependencies=[Depends(check_management_origin)])
async def create(body: Create):
    return await call("POST", "/rooms", json=body.model_dump())


def publish(result):
    source = "cell-arena"
    event = dict(version=1, status="finished", game_id=source, source=source, **result)
    payload = json.dumps(event, sort_keys=True).encode()
    game_ratings.register(source, "Cell Arena", source)
    game_ratings.submit_v1(
        payload, hmac.digest(key, payload, "sha256").hex(), {source: key}
    )


@router.websocket("/play/{room}")
async def play(socket: WebSocket, room: str):
    global active, last_use
    # Reuse the portal's session and restriction check with the WS handshake headers.
    request = Request(
        dict(
            socket.scope,
            type="http",
            scheme="https" if socket.url.scheme == "wss" else "http",
            method="GET",
        )
    )
    accepted = False
    counted = False
    tasks = []
    try:
        if (
            socket.headers.get("origin")
            != f"{request.url.scheme}://{request.url.netloc}"
        ):
            raise HTTPException(403)
        await require_tavern_access(request)
        _, nick = await profile_api.identity(request)
        await socket.accept()
        accepted = True
        code = await asyncio.wait_for(socket.receive_text(), 4)
        if len(code) > 16:
            raise ValueError()
        uid = request.state.game_account["id"]
        ticket = await call(
            "POST",
            "/ticket",
            json={"room": room, "code": code, "user": str(uid), "nickname": nick},
        )
        active += 1
        counted = True
        async with unix_connect(
            str(Path(directory.name) / "game.sock"),
            uri="ws://localhost/ws/" + ticket["ticket"],
            max_queue=4,
        ) as ws:

            async def forward():
                while True:
                    message = await socket.receive_text()
                    if len(message) > 256:
                        return
                    await ws.send(message)

            async def render():
                published = False
                refresh = 0.0
                textures = {}

                def resolve(members):
                    try:
                        with skins.connection() as db:
                            return {
                                i: skin["hash"]
                                for i, uid in members
                                if (skin := skins.selected(db, int(uid)))
                            }
                    except (OSError, sqlite3.Error):
                        return {}

                while True:
                    raw = await ws.recv()
                    frame = json.loads(raw)
                    members = frame.pop("members", [])
                    if time.monotonic() >= refresh:
                        textures = await asyncio.to_thread(resolve, members)
                        refresh = time.monotonic() + 2
                    frame["skins"] = textures
                    result = frame.pop("result", None)
                    if result and not published:
                        await asyncio.to_thread(publish, result)
                        published = True
                    await socket.send_json(frame)

            async def authorize():
                while True:
                    await asyncio.sleep(3)
                    await require_tavern_access(request)
                    await profile_api.identity(request)

            tasks = [asyncio.create_task(fn()) for fn in (forward, render, authorize)]
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                task.result()
    except Exception as exc:
        log.debug("Cell Arena: %s", type(exc).__name__)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        if counted:
            active -= 1
            last_use = time.monotonic()
        try:
            await socket.close(code=1000 if accepted else 1008)
        except (RuntimeError, WebSocketDisconnect):
            pass


router.include_router(player)

from .catalog_api import router as catalog_router

router.include_router(catalog_router)
