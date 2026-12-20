import json
from . import profile_api, game_profiles
import asyncio
import hashlib
import hmac
import logging
import os
import secrets
import shutil
import time
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote

import anyio
import asyncpg
import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.responses import (
    FileResponse,
    JSONResponse,
    RedirectResponse,
    Response,
    StreamingResponse,
)

from . import game_manager as gm
from .api.v1.live_access import active_account
from .core import database
from .core.security import ARGUS_SESSION_COOKIE, extract_argus_token
from .game_permissions import GAME_SUPERVISOR, game_role, can_manage_games
from . import isolated_games as isolation
from .game_hub_ui import ASSETS as STATUS_ASSETS
from .game_hub_ui import game_page
from .services.admin_service import token_digest
from .services.ad_auth import authenticate_ad
from .services.game_restrictions import active_restriction
from .services.live_access import watch

router = APIRouter(prefix="/tavern", include_in_schema=False)
GRANT_COOKIE = "argus_tavern"
GRANT_SECONDS = 12 * 60 * 60
EDITOR_COOKIE = "argus_tavern_editor"
EDITOR_SECONDS = 30 * 60
EDITOR_ATTEMPT_WINDOW = 5 * 60
EDITOR_ATTEMPT_LIMIT = 5
EDITOR_ATTEMPTS: dict[str, tuple[float, int]] = {}

ENTRY_PHRASE = b"Hearstone top 123"
GRANT_KEY = secrets.token_bytes(32)
GAME_PORT = 3210
STATUS_HEADERS = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
    "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
}
logger = logging.getLogger(__name__)


PROBE_INTERVAL = 5
PROBE_TIMEOUT = 2
START_WINDOW = 60
MAX_STARTS = 5


async def _stop_node(process):
    if process.returncode is None:
        try:
            process.terminate()
            await asyncio.wait_for(process.wait(), 3)
        except asyncio.TimeoutError:
            logger.warning("Tavern pid=%s SIGTERM timeout", process.pid)
            try:
                process.kill()
            except ProcessLookupError:
                pass
        except ProcessLookupError:
            pass
    await process.wait()


async def _pause(stop, seconds):
    try:
        await asyncio.wait_for(stop.wait(), seconds)
    except asyncio.TimeoutError:
        pass


async def _supervise(state, node, game, env, stop):
    starts = []
    async with httpx.AsyncClient(
        base_url=f"http://127.0.0.1:{GAME_PORT}",
        transport=isolation.transport("tavern"),
        trust_env=False,
        headers={
            "X-Manager": env["TAVERN_ARGUS_PROXY_KEY"],
            "X-Tavern-Proxy-Key": env["TAVERN_ARGUS_PROXY_KEY"],
        },
    ) as probe:
        while not stop.is_set():
            s = gm.state["tavern"]
            reason = gm.stopped("tavern")
            if reason:
                s.update(status=reason)
                await _pause(stop, 1)
                continue
            planned = False
            now = time.monotonic()
            starts = [t for t in starts if now - t < START_WINDOW]
            if len(starts) >= MAX_STARTS:
                delay = START_WINDOW - (now - starts[0])
                gm.event("tavern", "Пауза")
                logger.warning("Tavern restart limit, waiting %.2fs", delay)
                await _pause(stop, delay)
                continue
            starts.append(now)
            env["TAVERN_RESTORE_TTL"] = str(gm.settings.tavern.empty if gm.settings.tavern.cleanup else 0)
            process = None
            try:
                if isolation.ISOLATED:
                    process = await isolation.Lease.start(
                        "tavern", env["TAVERN_ARGUS_PROXY_KEY"], env["TAVERN_RESTORE_TTL"]
                    )
                else:
                    process = await asyncio.create_subprocess_exec(
                        node, "server.js", cwd=game, env=env, start_new_session=True
                    )
                s.update(pid=process.pid, started=time.time(), status="Запускается")
                gm.event("tavern", "Запуск")
                logger.info("Tavern started pid=%s starts=%s", process.pid, len(starts))
                failures = 0
                startup_deadline = time.monotonic() + 30
                await _pause(stop, 0.3)
                while not stop.is_set() and process.returncode is None:
                    try:
                        if "tavern" in gm.restart or (
                            "tavern" not in gm.clients and gm.stopped("tavern")
                        ):
                            planned = True
                            break
                        response = await asyncio.wait_for(
                            probe.get("/_health"), PROBE_TIMEOUT
                        )
                        response.raise_for_status()
                        if response.status_code != 204:
                            raise ValueError("unexpected health response")
                        gm.clients["tavern"] = probe
                        if not await gm.sync("tavern"):
                            planned = True
                            break
                    except (httpx.HTTPError, asyncio.TimeoutError, ValueError) as error:
                        failures += 1
                        logger.warning(
                            "Tavern pid=%s probe=%s error=%s",
                            process.pid,
                            failures,
                            type(error).__name__,
                        )
                        if failures >= 3 and (
                            state.tavern_ready or time.monotonic() >= startup_deadline
                        ):
                            gm.event("tavern", "Зависание")
                            break
                    else:
                        if not state.tavern_ready:
                            gm.event("tavern", "Готовность")
                            logger.info("Tavern ready pid=%s", process.pid)
                        state.tavern_ready = True
                        failures = 0
                    await _pause(stop, PROBE_INTERVAL if state.tavern_ready else 1)
            except OSError:
                gm.event("tavern", "Ошибка запуска")
            finally:
                gm.clients.pop("tavern", None)
                gm.restart.discard("tavern")
                s.update(pid=None, rooms=None, connections=None)
                gm.event("tavern", "Остановка")
                if not planned and not stop.is_set():
                    s.update(
                        status="Восстановление",
                        error="Процесс завершился или не отвечает",
                    )
                    gm.event("tavern", "Сбой")
                    if not gm.settings.tavern.recover:
                        gm.paused.add("tavern")
                    else:
                        s["restarts"] += 1
                        gm.event("tavern", "Перезапуск")
                state.tavern_ready = False
                if process is not None:
                    await _stop_node(process)
                    logger.log(
                        logging.INFO if stop.is_set() else logging.WARNING,
                        "Tavern stopped pid=%s returncode=%s",
                        process.pid,
                        process.returncode,
                    )
            await _pause(stop, 1)


@asynccontextmanager
async def game_pool_lifespan(app):
    cfg = database.settings
    app.state.game_pool = await asyncpg.create_pool(
        host=cfg.DB_HOST,
        port=cfg.DB_PORT,
        user=cfg.DB_USER,
        password=cfg.DB_PASSWORD,
        database=cfg.DB_NAME,
        min_size=0,
        max_size=2,
        timeout=3,
        command_timeout=5,
        server_settings={"timezone": "UTC"},
    )
    try:
        yield
    finally:
        app.state.game_pool.terminate()


@asynccontextmanager
async def tavern_lifespan(app):
    async with game_pool_lifespan(app), _node_lifespan(app):
        yield


@asynccontextmanager
async def _node_lifespan(app):
    node = shutil.which("node")
    project = Path(__file__).resolve().parents[2]
    game = project / "tavern"
    app.state.tavern = None
    if not isolation.ISOLATED and (not node or not (game / "server.js").is_file()):
        yield
        return

    default_data = Path(__file__).resolve().parents[1] / "data" / "tavern"
    data = Path(os.environ.get("ARGUS_TAVERN_DATA_DIR", default_data)).resolve()
    proxy_key = secrets.token_hex(32)
    env = {
        # Do not forward portal DB, LDAP or unrelated service credentials to Node.
        **{key: os.environ[key] for key in (
            "PATH", "SystemRoot", "TEMP", "TMP", "TMPDIR", "LANG", "LC_ALL",
            "TZ", "LOCALAPPDATA", "TAVERN_RESTORE_TTL",
        ) if key in os.environ},
        "PORT": str(GAME_PORT),
        "TAVERN_PROFILE_DIR": str(data / "profile"),
        "TAVERN_DATA_DIR": str(data / "leaderboard"),
        "TAVERN_ROOM_DIR": str(data / "rooms"),
        "TAVERN_EDITOR_DIR": str(data / "editor"),
        "TAVERN_OPEN_BROWSER": "0",
        "TAVERN_ARGUS_PROXY_KEY": proxy_key,
    }
    options = dict(
        base_url=f"http://127.0.0.1:{GAME_PORT}",
        headers={"X-Tavern-Proxy-Key": proxy_key},
        timeout=httpx.Timeout(25, pool=2),
        trust_env=False,
    )
    async with (
        httpx.AsyncClient(transport=isolation.transport("tavern"), **options) as client,
        httpx.AsyncClient(transport=isolation.transport("tavern"), **options) as events,
    ):
        app.state.tavern = client
        app.state.tavern_events = events
        app.state.tavern_ready = False
        stop = asyncio.Event()
        task = asyncio.create_task(_supervise(app.state, node, game, env, stop))
        try:
            yield
        finally:
            app.state.tavern = app.state.tavern_events = None
            stop.set()
            await task


class _ProxyStream(StreamingResponse):
    async def __call__(self, scope, receive, send):
        try:
            await super().__call__(scope, receive, send)
        finally:
            # Disconnect can cancel send before the generator starts or while suspended at yield.
            with anyio.CancelScope(shield=True):
                try:
                    await self.body_iterator.aclose()
                finally:
                    await self.upstream.aclose()


class Activation(BaseModel):
    phrase: str = Field(max_length=64)


async def game_session(
    request: Request, session_hash: str, *, check_restrictions: bool = True
):
    if database.pool is None:
        raise HTTPException(404, headers=STATUS_HEADERS)
    async with request.app.state.game_pool.acquire(timeout=3) as conn:
        account = await conn.fetchrow(
            """
            SELECT account.id, account.role, LOWER(account.username) AS username, session.public_id AS session_id
            FROM public.argus_sessions AS session
            JOIN public.argus_users AS account ON LOWER(account.username) = LOWER(session.username)
            WHERE session.token_hash = $1 AND session.expires_at > NOW()
              AND account.is_active AND (account.tavern_access OR LOWER(account.username) = $2);
            """,
            session_hash,
            GAME_SUPERVISOR,
        )
        if account is None:
            raise HTTPException(404, headers=STATUS_HEADERS)
        request.state.game_account = dict(account)
        restriction = (
            await active_restriction(conn, account["username"], request)
            if check_restrictions
            else None
        )
        return game_role(account["role"], account["username"]), restriction


def _signature(token: str, expires: str) -> str:
    return hmac.new(
        GRANT_KEY, f"{expires}:{token}".encode(), hashlib.sha256
    ).hexdigest()


def _validated_grant_hash(request: Request) -> str:
    token = request.cookies.get(ARGUS_SESSION_COOKIE)
    expires, _, signature = request.cookies.get(GRANT_COOKIE, "").partition(".")
    if not (
        token
        and expires.isascii()
        and expires.isdecimal()
        and len(expires) <= 12
        and int(expires) > time.time()
        and hmac.compare_digest(_signature(token, expires).encode(), signature.encode())
    ):
        raise HTTPException(404, headers=STATUS_HEADERS)
    return token_digest(token)


async def require_tavern_manager_session(request: Request) -> None:
    role, _ = await game_session(
        request, _validated_grant_hash(request), check_restrictions=False
    )
    if not can_manage_games(role):
        raise HTTPException(
            403, "Недостаточно прав для управления играми", headers=STATUS_HEADERS
        )


async def require_tavern_access(request: Request) -> str:
    role, restriction = await game_session(request, _validated_grant_hash(request))
    if restriction:
        destination = request.headers.get("sec-fetch-dest")
        if (
            request.scope["type"] == "http"
            and request.method == "GET"
            and (
                destination == "document"
                or (
                    destination is None
                    and "text/html" in request.headers.get("accept", "")
                )
            )
        ):
            raise HTTPException(
                307, headers={**STATUS_HEADERS, "Location": "/tavern/restricted"}
            )
        raise HTTPException(
            423, {"code": "games_restricted", **restriction}, headers=STATUS_HEADERS
        )
    return role


@router.get("/access-status")
async def access_status(request: Request):
    role, restriction = await game_session(request, _validated_grant_hash(request))
    return JSONResponse(
        {**(restriction or {"blocked": False}), "can_manage": can_manage_games(role)},
        headers=STATUS_HEADERS,
    )


@router.get("/restricted")
async def restriction_page(request: Request):
    role, restriction = await game_session(request, _validated_grant_hash(request))
    if not restriction:
        return RedirectResponse("/tavern/hub/", headers=STATUS_HEADERS)
    return game_page("restricted.html", STATUS_HEADERS, manager=can_manage_games(role))


@router.get("/access-ui/{asset}")
async def access_ui(request: Request, asset: str):
    if asset in ("hub.css", "hub.js", "editor-login.js"):
        await require_tavern_manager_session(request)
    elif asset in ("restricted.css", "restricted.js", "access-watch.js"):
        await game_session(
            request, _validated_grant_hash(request), check_restrictions=False
        )
    else:
        raise HTTPException(404, headers=STATUS_HEADERS)
    return FileResponse(STATUS_ASSETS / asset, headers=STATUS_HEADERS)


def _check_post(request: Request) -> None:
    if request.headers.get("sec-fetch-site") not in (None, "same-origin"):
        raise HTTPException(403)
    if (
        request.headers.get("content-type", "").split(";", 1)[0].lower()
        != "application/json"
    ):
        raise HTTPException(415)


class EditorLogin(BaseModel):
    password: str = Field(min_length=1, max_length=256)


def _editor_signature(request: Request, expires: str) -> str:
    token = request.cookies.get(ARGUS_SESSION_COOKIE, "")
    return hmac.new(GRANT_KEY, f"editor:{expires}:{token}".encode(), hashlib.sha256).hexdigest()


def _editor_unlocked(request: Request) -> bool:
    expires, _, signature = request.cookies.get(EDITOR_COOKIE, "").partition(".")
    return bool(
        expires.isascii() and expires.isdecimal() and len(expires) <= 12
        and int(expires) > time.time()
        and hmac.compare_digest(_editor_signature(request, expires).encode(), signature.encode())
    )


@router.get("/editor-login")
async def editor_login_page(request: Request):
    await require_tavern_manager_session(request)
    if _editor_unlocked(request):
        return RedirectResponse("/tavern/editor.html", headers=STATUS_HEADERS)
    return FileResponse(STATUS_ASSETS / "editor-login.html", headers=STATUS_HEADERS)


@router.post("/editor-login", status_code=204)
async def editor_login(body: EditorLogin, request: Request):
    _check_post(request)
    origin = request.headers.get("origin")
    if origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}":
        raise HTTPException(403, headers=STATUS_HEADERS)
    await require_tavern_manager_session(request)
    username = request.state.game_account["username"]
    now = time.monotonic()
    for login, (until, _) in list(EDITOR_ATTEMPTS.items()):
        if until <= now:
            del EDITOR_ATTEMPTS[login]
    until, attempts = EDITOR_ATTEMPTS.get(username, (now + EDITOR_ATTEMPT_WINDOW, 0))
    if attempts >= EDITOR_ATTEMPT_LIMIT:
        raise HTTPException(
            429, "Слишком много попыток. Попробуйте позже.",
            headers={**STATUS_HEADERS, "Retry-After": str(max(1, int(until - now)))},
        )
    EDITOR_ATTEMPTS[username] = (until, attempts + 1)
    if not await authenticate_ad(username, body.password):
        raise HTTPException(401, "Неверный пароль АРГУСа.", headers=STATUS_HEADERS)
    EDITOR_ATTEMPTS.pop(username, None)
    expires = str(int(time.time()) + EDITOR_SECONDS)
    response = Response(status_code=204, headers=STATUS_HEADERS)
    response.set_cookie(
        EDITOR_COOKIE, f"{expires}.{_editor_signature(request, expires)}",
        max_age=EDITOR_SECONDS, path="/tavern", httponly=True,
        secure=request.url.scheme == "https", samesite="strict",
    )
    return response


@router.post(
    "/activate",
    status_code=204,
    responses={423: {"description": "Игры временно закрыты"}},
)
async def activate(body: Activation, request: Request):
    _check_post(request)
    token = extract_argus_token(request)
    if not token:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    if not hmac.compare_digest(body.phrase.encode(), ENTRY_PHRASE):
        raise HTTPException(404, headers=STATUS_HEADERS)
    _, restriction = await game_session(request, token_digest(token))
    expires = str(int(time.time()) + GRANT_SECONDS)
    response = (
        JSONResponse(
            {"detail": {"code": "games_restricted", **restriction}},
            status_code=423,
            headers=STATUS_HEADERS,
        )
        if restriction
        else Response(status_code=204, headers=STATUS_HEADERS)
    )
    if not request.cookies.get(ARGUS_SESSION_COOKIE):
        # A normal page navigation cannot send the API authorization header.
        response.set_cookie(
            ARGUS_SESSION_COOKIE,
            token,
            path="/",
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="lax",
        )
    response.set_cookie(
        GRANT_COOKIE,
        f"{expires}.{_signature(token, expires)}",
        max_age=GRANT_SECONDS,
        path="/tavern",
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="strict",
    )
    return response


@router.get("")
async def redirect_to_hub(request: Request):
    await require_tavern_access(request)
    return RedirectResponse("/tavern/hub/", headers={"Cache-Control": "no-store"})


@router.api_route("/{resource:path}", methods=["GET", "POST"])
async def game(request: Request, resource: str):
    manages_tavern = resource in ("editor.html", "editor.css") or resource.startswith("api/editor/")
    editor_asset = _editor_unlocked(request) and (resource in ("react-client.js", "game-settings.js") or resource.startswith("assets/"))
    if manages_tavern or editor_asset:
        await require_tavern_manager_session(request)
        if resource != "editor.css" and not _editor_unlocked(request):
            if resource == "editor.html" and request.method == "GET":
                return RedirectResponse("/tavern/editor-login", headers=STATUS_HEADERS)
            raise HTTPException(401, headers=STATUS_HEADERS)
    else:
        await require_tavern_access(request)
    if (
        request.method == "GET"
        and not resource
        and request.query_params.get("play") != "1"
    ):
        return RedirectResponse("/tavern/hub/", headers={"Cache-Control": "no-store"})
    if resource.startswith("/") or "//" in resource or any(part in (".", "..") for part in resource.split("/")) or "\\" in resource:
        raise HTTPException(404)
    if resource in ("_health", "_manager") or resource.startswith("api/folder/"):
        raise HTTPException(404)
    public, nick = ("", "") if manages_tavern or editor_asset else await profile_api.identity(request)
    body = None
    headers = {"x-tavern-manager": "1"} if manages_tavern else {"x-argus-player": public}
    if request.method == "POST":
        _check_post(request)
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > (1410000 if manages_tavern else 8192):
                raise HTTPException(413)
        if resource.startswith("api/") and not manages_tavern:
            try:
                payload = json.loads(body or b"{}")
                if not isinstance(payload, dict):
                    raise ValueError()
                payload.update(name=nick, playerId=public)
                body = json.dumps(payload,ensure_ascii=False).encode()
            except ValueError:
                raise HTTPException(400)
        headers["Content-Type"] = "application/json"

    events = resource == "api/events" and request.method == "GET"

    def unavailable():
        # EventSource stops reconnecting after a non-200 response.
        if events:
            return Response(
                "retry: 3000\n\n",
                media_type="text/event-stream",
                headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
            )
        raise HTTPException(503)

    pool = "tavern_events" if events else "tavern"
    client = getattr(request.app.state, pool, None)
    if client is None or not request.app.state.tavern_ready:
        return unavailable()
    upstream_path = "/" + quote(resource, safe="/")
    if resource == "api/events" and request.url.query:
        upstream_path += "?" + request.url.query
    upstream = client.build_request(
        request.method,
        upstream_path,
        headers=headers,
        content=bytes(body) if body is not None else None,
    )
    try:
        result = await client.send(upstream, stream=True)
    except httpx.RequestError:
        return unavailable()
    if resource == "api/leaderboard" and result.status_code == 200:
        try:
            await result.aread()
            data = result.json()
        finally:
            await result.aclose()
        names = await asyncio.to_thread(game_profiles.names)
        data["players"] = [dict(p, name=names[p["id"]]) for p in data["players"] if p["id"] in names]
        for rank, player in enumerate(data["players"], 1):
            player["rank"] = rank
            player["id"] = "me" if player["id"] == public else ""
        return JSONResponse(data, headers={"Cache-Control": "private, no-store"})
    if events and result.status_code == 503:
        await result.aclose()
        return unavailable()

    outgoing = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex"}
    for name in ("content-type", "x-accel-buffering", "x-content-type-options", "content-security-policy"):
        if name in result.headers:
            outgoing[name] = result.headers[name]

    async def verify(signal):
        while True:
            signal.clear()
            await require_tavern_access(request)
            try:
                await asyncio.wait_for(signal.wait(), timeout=5)
            except TimeoutError:
                pass

    async def stream():
        try:
            if resource != "api/events":
                async for chunk in result.aiter_bytes():
                    yield chunk
                return

            account = getattr(
                request.state, "game_account", None
            ) or await active_account(request.cookies.get(ARGUS_SESSION_COOKIE))
            if not account:
                return
            with watch(account["username"], account["session_id"]) as signal:
                authorizer = asyncio.create_task(verify(signal))
                chunks = result.aiter_bytes()
                chunk = None
                try:
                    while True:
                        chunk = asyncio.create_task(anext(chunks))
                        done, _ = await asyncio.wait(
                            (chunk, authorizer), return_when=asyncio.FIRST_COMPLETED
                        )
                        if authorizer in done:
                            return
                        try:
                            yield chunk.result()
                        except StopAsyncIteration:
                            return
                finally:
                    tasks = [task for task in (chunk, authorizer) if task is not None]
                    for task in tasks:
                        task.cancel()
                    with anyio.CancelScope(shield=True):
                        await asyncio.gather(*tasks, return_exceptions=True)
        except httpx.RequestError as error:
            logger.warning("Tavern stream interrupted error=%s", type(error).__name__)
            if resource != "api/events":
                raise

    response = _ProxyStream(stream(), status_code=result.status_code, headers=outgoing)
    response.upstream = result
    return response
