import asyncio
import hashlib
import hmac
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
import secrets
import shutil
import time
from urllib.parse import quote

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.responses import RedirectResponse, Response, StreamingResponse

from .core import database
from .core.security import ARGUS_SESSION_COOKIE, extract_argus_token
from .services.admin_service import token_digest

router = APIRouter(prefix="/tavern", include_in_schema=False)
GRANT_COOKIE = "argus_tavern"
GRANT_SECONDS = 12 * 60 * 60
ENTRY_PHRASE = b"Hearstone top 123"
GRANT_KEY = secrets.token_bytes(32)
GAME_PORT = 3210
logger = logging.getLogger(__name__)


@asynccontextmanager
async def tavern_lifespan(app):
    node = shutil.which("node")
    project = Path(__file__).resolve().parents[2]
    game = project / "tavern"
    app.state.tavern = None
    if not node or not (game / "server.js").is_file():
        yield
        return

    default_data = Path(__file__).resolve().parents[1] / "data" / "tavern"
    data = Path(os.environ.get("ARGUS_TAVERN_DATA_DIR", default_data)).resolve()
    proxy_key = secrets.token_hex(32)
    try:
        process = await asyncio.create_subprocess_exec(
            node, "server.js", cwd=game,
            env={
                **os.environ,
                "PORT": str(GAME_PORT),
                "TAVERN_PROFILE_DIR": str(data / "profile"),
                "TAVERN_DATA_DIR": str(data / "leaderboard"),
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


async def require_active_game_session(session_hash: str) -> str:
    if database.pool is None:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    async with database.pool.acquire() as conn:
        role = await conn.fetchval(
            """
            SELECT account.role
            FROM public.argus_sessions AS session
            JOIN public.argus_users AS account ON LOWER(account.username) = LOWER(session.username)
            WHERE session.token_hash = $1 AND session.expires_at > NOW()
              AND account.is_active AND account.tavern_access;
            """,
            session_hash,
        )
    if role is None:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    return role


async def _tavern_session(request: Request) -> tuple[str, str]:
    token = request.cookies.get(ARGUS_SESSION_COOKIE)
    if not token:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    return token, await require_active_game_session(token_digest(token))


def _signature(token: str, expires: str) -> str:
    return hmac.new(GRANT_KEY, f"{expires}:{token}".encode(), hashlib.sha256).hexdigest()


async def require_tavern_access(request: Request) -> str:
    token, role = await _tavern_session(request)
    expires, _, signature = request.cookies.get(GRANT_COOKIE, "").partition(".")
    if not (
        expires.isascii() and expires.isdecimal() and len(expires) <= 12
        and int(expires) > time.time()
        and hmac.compare_digest(_signature(token, expires).encode(), signature.encode())
    ):
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    return role


def _check_post(request: Request) -> None:
    if request.headers.get("sec-fetch-site") not in (None, "same-origin"):
        raise HTTPException(403)
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/json":
        raise HTTPException(415)


@router.post("/activate", status_code=204)
async def activate(body: Activation, request: Request):
    _check_post(request)
    token = extract_argus_token(request)
    if not token:
        raise HTTPException(404, headers={"Cache-Control": "private, no-store"})
    await require_active_game_session(token_digest(token))
    if not hmac.compare_digest(body.phrase.encode(), ENTRY_PHRASE):
        raise HTTPException(404)
    expires = str(int(time.time()) + GRANT_SECONDS)
    response = Response(status_code=204, headers={"Cache-Control": "no-store"})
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
    await require_tavern_access(request)
    if request.method == "GET" and not resource and request.query_params.get("play") != "1":
        return RedirectResponse("/tavern/hub/", headers={"Cache-Control": "no-store"})
    if any(part in (".", "..") for part in resource.split("/")) or "\\" in resource:
        raise HTTPException(404)
    if resource.startswith("api/folder/"):
        raise HTTPException(404)
    body = None
    headers = {}
    if request.method == "POST":
        _check_post(request)
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > 8192:
                raise HTTPException(413)
        headers["Content-Type"] = "application/json"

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
    for name in ("content-type", "x-accel-buffering"):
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
