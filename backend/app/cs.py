"""Optional CS service behind the same access checks as the game hub."""

import asyncio
import json
from fastapi.responses import JSONResponse
from . import profile_api, game_profiles
import os
import re
import secrets
import signal
import time
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote

import httpx
from fastapi import APIRouter, HTTPException, Request, WebSocket, WebSocketDisconnect
from starlette.background import BackgroundTask
from starlette.responses import StreamingResponse
from websockets.asyncio.client import connect, unix_connect
from . import isolated_games as isolation
from websockets.exceptions import ConnectionClosed, InvalidStatus

from . import game_manager as gm
from .cs_assets import missing_files
from .tavern import require_tavern_access

router = APIRouter(prefix="/tavern/cs", include_in_schema=False)
root = Path(__file__).resolve().parents[2] / "cs"


async def stop_group(process):
    if isinstance(process, isolation.Lease):
        process.terminate()
        await process.wait()
        return
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(process.pid, sig)
        except ProcessLookupError:
            break
        if sig == signal.SIGTERM:
            try:
                await asyncio.wait_for(process.wait(), 4)
            except asyncio.TimeoutError:
                pass
    await process.wait()


async def supervise(app):
    s = gm.state["cs"]
    data = Path(
        os.getenv("ARGUS_CS_DATA_DIR", root.parent / "backend/data/cs")
    ).resolve()
    attempts = []
    failures = 0
    while True:
        reason = gm.stopped("cs")
        if reason:
            s.update(status=reason)
            await asyncio.sleep(1)
            continue
        now = time.monotonic()
        attempts = [t for t in attempts if now - t < 300]
        if failures and len(attempts) >= 5:
            s.update(status="Временно ограничена")
            gm.event("cs", "Пауза")
            await asyncio.sleep(60)
            continue
        if failures:
            attempts.append(now)
            s["restarts"] += 1
            gm.event("cs", "Перезапуск")
        key = secrets.token_hex(32)
        process = None
        planned = False
        s.update(status="Восстановление" if failures else "Запускается")
        try:
            if isolation.ISOLATED:
                process = await isolation.Lease.start("cs", key)
            else:
                data.mkdir(parents=True, exist_ok=True)
                process = await asyncio.create_subprocess_exec(
                    "bun",
                    "server.ts",
                    cwd=root,
                    start_new_session=True,
                    env={
                        "PATH": os.environ["PATH"],
                        "CS_DB": str(data / "stats.sqlite"),
                        "CS_PROXY_KEY": key,
                        "CS_SNOKI_MAP": os.getenv("CS_SNOKI_MAP", ""),
                        "CS_SNOKI_DOCKER": os.getenv("CS_SNOKI_DOCKER", ""),
                    },
                )
            s.update(pid=process.pid, started=time.time())
            gm.event("cs", "Запуск")
            async with (
                httpx.AsyncClient(
                    base_url="http://127.0.0.1:8779", transport=isolation.transport("cs"), trust_env=False
                ) as client,
                httpx.AsyncClient(
                    base_url="http://127.0.0.1:8779", transport=isolation.transport("cs"),
                    trust_env=False,
                    headers={"x-cs-key": key, "x-manager": key},
                ) as probe,
            ):
                missed = 0
                next_probe = 0
                await asyncio.sleep(0.5)
                while process.returncode is None:
                    if gm.stopped("cs") or "cs" in gm.restart:
                        planned = True
                        break
                    if time.monotonic() >= next_probe:
                        try:
                            response = await asyncio.wait_for(probe.get("/_health"), 3)
                            response.raise_for_status()
                            gm.clients["cs"] = probe
                            if not await gm.sync("cs"):
                                planned = True
                                break
                            if app.state.cs is None:
                                gm.event("cs", "Готовность")
                            app.state.cs = (client, key, process)
                            missed = 0
                            if time.time() - s["started"] > 300:
                                failures = 0
                        except (httpx.HTTPError, TimeoutError, ValueError):
                            missed += 1
                            if missed >= 3:
                                gm.event("cs", "Зависание")
                                break
                        next_probe = time.monotonic() + 10
                    try:
                        await asyncio.wait_for(process.wait(), 1)
                    except asyncio.TimeoutError:
                        pass
        except OSError as exc:
            s["error"] = type(exc).__name__
            gm.event("cs", "Ошибка запуска")
        finally:
            app.state.cs = None
            gm.clients.pop("cs", None)
            gm.restart.discard("cs")
            if process:
                await stop_group(process)
            s.update(pid=None, connections=None, rooms=None)
            gm.event("cs", "Остановка")
        if planned:
            failures = 0
        else:
            failures += 1
            s.update(
                status="Ошибка запуска",
                error="Процесс завершился или не отвечает" if process else s["error"],
            )
            gm.event("cs", "Сбой")
            if not gm.settings.cs.recover:
                gm.paused.add("cs")
            await asyncio.sleep(min(30, 2 ** min(failures, 5)))


@asynccontextmanager
async def cs_lifespan(app):
    app.state.cs = None
    try:
        available = not missing_files(
            root, lambda name: (root / name).is_file() and (root / name).stat().st_size > 0
        )
    except (OSError, ValueError):
        available = False
    if not isolation.ISOLATED and not available:
        gm.state["cs"]["status"] = "Ресурсы не подключены"
        yield
        return
    task = asyncio.create_task(supervise(app))
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)


async def authorize(request):
    client_info = getattr(request.app.state, "cs", None)
    if gm.stopped("cs") or not client_info or client_info[2].returncode is not None:
        raise HTTPException(404)
    await require_tavern_access(request)
    account = request.state.game_account
    if not account:
        raise HTTPException(403)
    client, key, _ = client_info
    public,nick = await profile_api.identity(request)
    return client, {"x-cs-key": key, "x-cs-user": public, "x-cs-nick": quote(nick,safe="")}


def check_origin(request):
    scheme = "https" if request.url.scheme in ("https", "wss") else "http"
    if (
        request.headers.get("sec-fetch-site") not in (None, "same-origin")
        or request.headers.get("origin") != f"{scheme}://{request.headers['host']}"
    ):
        raise HTTPException(403)


@router.api_route("/{resource:path}", methods=["GET", "POST"])
async def cs_http(request: Request, resource: str):
    client, headers = await authorize(request)
    if (
        not re.fullmatch(r"[a-zA-Z0-9_./-]*", resource)
        or "." in resource.split("/")
        or ".." in resource
        or "//" in resource
        or resource.startswith("/")
    ):
        raise HTTPException(404)
    if resource in ("room", "simulation", "_health", "_manager"):
        raise HTTPException(404)
    body = bytearray()
    if request.method == "POST":
        check_origin(request)
        if (
            resource != "lobby"
            or request.headers.get("content-type") != "application/json"
        ):
            raise HTTPException(400)
        headers["content-type"] = "application/json"
        async for part in request.stream():
            if len(body) + len(part) > 4096:
                raise HTTPException(413)
            body.extend(part)
    if resource=="lobby" and body:
        try:
            payload = json.loads(body)
            if not isinstance(payload,dict):
                raise ValueError()
            if "target" in payload:
                names = await asyncio.to_thread(game_profiles.names)
                target = str(payload["target"]).strip().casefold()
                payload["target"] = next((k for k,v in names.items() if v.casefold()==target), "")
                if not payload["target"]:
                    return JSONResponse({"error":"Игровой профиль не найден"},status_code=400)
            body = json.dumps(payload,ensure_ascii=False).encode()
        except ValueError:
            raise HTTPException(400)
    req = client.build_request(
        request.method, "/" + resource, headers=headers, content=bytes(body)
    )
    try:
        upstream = await client.send(req, stream=True)
    except httpx.HTTPError as error:
        raise HTTPException(503) from error
    if resource in ("stats","account","lobby") and upstream.status_code==200:
        try:
            await upstream.aread()
            result = upstream.json()
        finally:
            await upstream.aclose()
        names = await asyncio.to_thread(game_profiles.names)
        if resource=="account":
            result["username"]=names.get(headers["x-cs-user"],"—")
        elif resource=="stats":
            result["account"]=names.get(headers["x-cs-user"],"—")
            result["board"]=[dict(r,account=names[r["account"]]) for r in result["board"] if r["account"] in names]
        else:
            result["me"]=names.get(result["me"],"—")
            for room in result["rooms"]:
                room["owner"]=names.get(room["owner"],"—")
                for field in ("members","sent"):
                    room[field]=[names[k] for k in room[field] if k in names]
        return JSONResponse(result,headers={"Cache-Control":"private, no-store"})
    response_headers = {
        k: v
        for k, v in upstream.headers.items()
        if k
        in (
            "content-type",
            "content-length",
            "x-frame-options",
            "cross-origin-resource-policy",
        )
    }
    response_headers["cache-control"] = "private, no-store"

    async def stream():
        try:
            async for chunk in upstream.aiter_raw():
                yield chunk
        finally:
            await upstream.aclose()

    return StreamingResponse(
        stream(),
        status_code=upstream.status_code,
        headers=response_headers,
        background=BackgroundTask(upstream.aclose),
    )


async def relay(browser, game, identity):
    async def upload():
        while True:
            message = await browser.receive()
            if message["type"] == "websocket.disconnect":
                return
            await game.send(
                message["bytes"]
                if "bytes" in message and message["bytes"] is not None
                else message["text"]
            )

    async def download():
        while True:
            packet = await game.recv()
            if isinstance(packet, str):
                await browser.send_text(packet)
            else:
                await browser.send_bytes(packet)

    async def verify():
        while True:
            await asyncio.sleep(15)
            _, current = await authorize(browser)
            if identity != current["x-cs-user"]:
                raise HTTPException(403)

    tasks = [asyncio.create_task(fn()) for fn in (upload, download, verify)]
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


@router.websocket("/room")
async def cs_socket(browser: WebSocket):
    try:
        check_origin(browser)
        _, headers = await authorize(browser)
        if os.getenv("CS_SNOKI_MAP"):
            headers["x-snoki-role"] = await asyncio.to_thread(game_profiles.snoki_public, headers["x-cs-user"])
        code = browser.query_params.get("code", "")
        ticket = browser.headers.get("sec-websocket-protocol")
        if not re.fullmatch("[0-9]{6}", code):
            raise HTTPException(400)
        if ticket:
            if not re.fullmatch("[a-f0-9-]{36}", ticket):
                raise HTTPException(400)
            headers["x-cs-ticket"] = ticket
        uri = f"ws://127.0.0.1:8779/room?code={code}"
        connector = unix_connect if isolation.ISOLATED else connect
        options = {"path": isolation.endpoint("cs", "http")} if isolation.ISOLATED else {}
        async with connector(
            uri=uri, **options,
            additional_headers=headers,
            compression=None,
            proxy=None,
            max_size=65536,
            close_timeout=2,
        ) as game:
            await browser.accept(subprotocol=ticket)
            await relay(browser, game, headers["x-cs-user"])
    except WebSocketDisconnect:
        return
    except ConnectionClosed as error:
        frame = error.rcvd
        if frame and 4000 <= frame.code <= 4999:
            await browser.close(frame.code, frame.reason)
        else:
            await browser.close(1011)
    except (HTTPException, InvalidStatus):
        await browser.close(4403)
    except (OSError, TimeoutError):
        await browser.close(1011)
