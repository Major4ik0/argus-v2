import asyncio
import hashlib
import hmac
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
import secrets
import shutil
import tempfile
import time
from urllib.parse import quote
from uuid import NAMESPACE_URL, uuid5

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.responses import FileResponse, JSONResponse, RedirectResponse, Response, StreamingResponse

from .core import database
from .core.security import ARGUS_SESSION_COOKIE, extract_argus_token
from .game_permissions import GAME_SUPERVISOR, game_role, can_manage_games
from .game_hub_ui import ASSETS as STATUS_ASSETS, game_page
from .services.ad_auth import authenticate_ad
from .services.admin_service import token_digest
from .services.game_restrictions import active_restriction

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
    "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex",
    "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
}
logger = logging.getLogger(__name__)


def _shared_tavern_key(data: Path) -> bytes:
    data.mkdir(parents=True, exist_ok=True)
    target = data / "session.key"
    if not target.is_file():
        with tempfile.NamedTemporaryFile(dir=data, delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(secrets.token_bytes(32))
        try:
            # Only one worker publishes a complete key on a shared data volume.
            os.link(temporary, target)
        except FileExistsError:
            pass
        finally:
            temporary.unlink(missing_ok=True)
    key = target.read_bytes()
    if len(key) != 32:
        raise ValueError("Некорректный ключ сессий Янтарной таверны")
    return key


@asynccontextmanager
async def tavern_lifespan(app):
    global GRANT_KEY
    node = shutil.which("node")
    project = Path(__file__).resolve().parents[2]
    game = project / "tavern"
    app.state.tavern = None
    if not node or not (game / "server.js").is_file():
        yield
        return

    default_data = Path(__file__).resolve().parents[1] / "data" / "tavern"
    data = Path(os.environ.get("ARGUS_TAVERN_DATA_DIR", default_data)).resolve()
    try:
        GRANT_KEY = _shared_tavern_key(data)
    except (OSError, ValueError):
        logger.exception("Не удалось загрузить ключ Янтарной таверны")
        yield
        return
    proxy_key = hmac.new(GRANT_KEY, b"tavern-node-proxy", hashlib.sha256).hexdigest()
    try:
        process = await asyncio.create_subprocess_exec(
            node, "server.js", cwd=game,
            env={
                **os.environ,
                "PORT": str(GAME_PORT),
                "TAVERN_PROFILE_DIR": str(data / "profile"),
                "TAVERN_DATA_DIR": str(data / "leaderboard"),
                "TAVERN_EDITOR_DIR": str(data / "editor"),
                "TAVERN_OPEN_BROWSER": "0",
                "TAVERN_ARGUS_PROXY_KEY": proxy_key,
            },
        )
    except OSError:
        logger.exception("Не удалось запустить сервер таверны")
        yield
        return
    try:
        async with httpx.AsyncClient(
            base_url=f"http://127.0.0.1:{GAME_PORT}",
            headers={"X-Tavern-Proxy-Key": proxy_key},
            timeout=httpx.Timeout(25),
            trust_env=False,
        ) as client:
            app.state.tavern = client
            yield
    finally:
        app.state.tavern = None
        if process.returncode is None:
            try:
                process.terminate()
                await asyncio.wait_for(process.wait(), timeout=3)
            except ProcessLookupError:
                pass
            except asyncio.TimeoutError:
                process.kill()
                await process.wait()


class Activation(BaseModel):
    phrase: str = Field(max_length=64)


class EditorLogin(BaseModel):
    password: str = Field(min_length=1, max_length=256)


async def game_session(request: Request, session_hash: str, *, check_restrictions: bool = True):
    if database.pool is None:
        raise HTTPException(404, headers=STATUS_HEADERS)
    async with database.pool.acquire() as conn:
        account = await conn.fetchrow(
            """
            SELECT account.role, LOWER(account.username) AS username, COALESCE(NULLIF(account.full_name, ''), account.username) AS display_name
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
        request.state.tavern_player = str(uuid5(NAMESPACE_URL, "argus:tavern:" + account["username"]))
        request.state.tavern_name = account["display_name"]
        restriction = await active_restriction(conn, account["username"], request) if check_restrictions else None
        return game_role(account["role"], account["username"]), restriction, account["username"]


def _signature(token: str, expires: str) -> str:
    return hmac.new(GRANT_KEY, f"{expires}:{token}".encode(), hashlib.sha256).hexdigest()


def _validated_grant_hash(request: Request) -> str:
    token = request.cookies.get(ARGUS_SESSION_COOKIE)
    expires, _, signature = request.cookies.get(GRANT_COOKIE, "").partition(".")
    if not (
        token and expires.isascii() and expires.isdecimal() and len(expires) <= 12
        and int(expires) > time.time()
        and hmac.compare_digest(_signature(token, expires).encode(), signature.encode())
    ):
        raise HTTPException(404, headers=STATUS_HEADERS)
    return token_digest(token)


async def require_tavern_manager_session(request: Request) -> str:
    role, _, username = await game_session(request, _validated_grant_hash(request), check_restrictions=False)
    if not can_manage_games(role):
        raise HTTPException(403, "Недостаточно прав для управления играми", headers=STATUS_HEADERS)
    return username


async def require_tavern_access(request: Request) -> str:
    role, restriction, _ = await game_session(request, _validated_grant_hash(request))
    if restriction:
        destination = request.headers.get("sec-fetch-dest")
        if request.method == "GET" and (
            destination == "document" or (destination is None and "text/html" in request.headers.get("accept", ""))
        ):
            raise HTTPException(307, headers={**STATUS_HEADERS, "Location": "/tavern/restricted"})
        raise HTTPException(423, {"code": "games_restricted", **restriction}, headers=STATUS_HEADERS)
    return role


@router.get("/access-status")
async def access_status(request: Request):
    _, restriction, _ = await game_session(request, _validated_grant_hash(request))
    return JSONResponse(restriction or {"blocked": False}, headers=STATUS_HEADERS)


@router.get("/restricted")
async def restriction_page(request: Request):
    role, restriction, _ = await game_session(request, _validated_grant_hash(request))
    if not restriction:
        return RedirectResponse("/tavern/hub/", headers=STATUS_HEADERS)
    return game_page("restricted.html", STATUS_HEADERS, manager=can_manage_games(role))


@router.get("/access-ui/{asset}")
async def access_ui(request: Request, asset: str):
    if asset in ("hub.css", "hub.js", "editor-login.js"):
        await require_tavern_manager_session(request)
    elif asset in ("restricted.css", "restricted.js", "access-watch.js"):
        await game_session(request, _validated_grant_hash(request), check_restrictions=False)
    else:
        raise HTTPException(404, headers=STATUS_HEADERS)
    return FileResponse(STATUS_ASSETS / asset, headers=STATUS_HEADERS)


def _check_post(request: Request) -> None:
    if request.headers.get("sec-fetch-site") not in (None, "same-origin"):
        raise HTTPException(403)
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/json":
        raise HTTPException(415)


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
    username = await require_tavern_manager_session(request)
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


@router.post("/activate", status_code=204, responses={423: {"description": "Игры временно закрыты"}})
async def activate(body: Activation, request: Request):
    _check_post(request)
    token = extract_argus_token(request)
    if not token:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    if not hmac.compare_digest(body.phrase.encode(), ENTRY_PHRASE):
        raise HTTPException(404, headers=STATUS_HEADERS)
    _, restriction, _ = await game_session(request, token_digest(token))
    expires = str(int(time.time()) + GRANT_SECONDS)
    response = (
        JSONResponse({"detail": {"code": "games_restricted", **restriction}}, status_code=423, headers=STATUS_HEADERS)
        if restriction else Response(status_code=204, headers=STATUS_HEADERS)
    )
    if not request.cookies.get(ARGUS_SESSION_COOKIE):
        # A normal page navigation cannot send the API authorization header.
        response.set_cookie(
            ARGUS_SESSION_COOKIE, token, path="/", httponly=True,
            secure=request.url.scheme == "https", samesite="lax",
        )
    response.set_cookie(
        GRANT_COOKIE, f"{expires}.{_signature(token, expires)}",
        max_age=GRANT_SECONDS, path="/tavern", httponly=True,
        secure=request.url.scheme == "https", samesite="strict",
    )
    return response


@router.get("")
async def redirect_to_hub(request: Request):
    await require_tavern_access(request)
    return RedirectResponse("/tavern/hub/", headers={"Cache-Control": "no-store"})


@router.api_route("/{resource:path}", methods=["GET", "POST"])
async def game(request: Request, resource: str):
    manages_tavern = resource in ("editor.html", "editor.css") or resource.startswith("api/editor/")
    if manages_tavern:
        await require_tavern_manager_session(request)
        if resource != "editor.css" and not _editor_unlocked(request):
            if resource == "editor.html" and request.method == "GET":
                return RedirectResponse("/tavern/editor-login", headers=STATUS_HEADERS)
            raise HTTPException(401, "Подтвердите пароль для доступа к редактору.", headers=STATUS_HEADERS)
    else:
        await require_tavern_access(request)
    if request.method == "GET" and not resource and request.query_params.get("play") != "1":
        return RedirectResponse("/tavern/hub/", headers={"Cache-Control": "no-store"})
    if any(part in (".", "..") for part in resource.split("/")) or "\\" in resource:
        raise HTTPException(404)
    if resource.startswith("api/folder/"):
        raise HTTPException(404)
    body = None
    headers = {"X-Tavern-Manager": "1"} if manages_tavern else {}
    headers["X-Argus-Player"] = request.state.tavern_player
    if request.method == "POST":
        _check_post(request)
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > (1410000 if manages_tavern else 8192):
                raise HTTPException(413)
        headers["Content-Type"] = "application/json"
        if resource.startswith("api/") and not manages_tavern:
            try:
                payload = json.loads(body or b"{}")
                if not isinstance(payload, dict):
                    raise ValueError()
                payload.update(playerId=request.state.tavern_player, name=request.state.tavern_name)
                body = json.dumps(payload, ensure_ascii=False).encode()
            except ValueError:
                raise HTTPException(400)

    client = getattr(request.app.state, "tavern", None)
    if client is None:
        raise HTTPException(503)
    upstream_path = "/" + quote(resource, safe="/")
    if resource == "api/events" and request.url.query:
        upstream_path += "?" + request.url.query
    upstream = client.build_request(request.method, upstream_path, headers=headers,
                                    content=bytes(body) if body is not None else None)
    try:
        result = await client.send(upstream, stream=True)
    except httpx.RequestError as error:
        raise HTTPException(503) from error

    outgoing = {"Cache-Control": "private, no-store", "X-Robots-Tag": "noindex"}
    for name in ("content-type", "x-accel-buffering", "x-content-type-options", "content-security-policy"):
        if name in result.headers:
            outgoing[name] = result.headers[name]

    async def stream():
        next_check = time.monotonic() + 10
        try:
            async for chunk in result.aiter_bytes():
                if resource == "api/events" and time.monotonic() >= next_check:
                    try:
                        await require_tavern_access(request)
                    except HTTPException:
                        return
                    next_check = time.monotonic() + 10
                yield chunk
        finally:
            await result.aclose()

    return StreamingResponse(stream(), status_code=result.status_code, headers=outgoing)
