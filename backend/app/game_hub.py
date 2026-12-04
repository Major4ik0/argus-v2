import hashlib
import hmac
import json
import logging
import mimetypes
import re
import secrets
import time
from pathlib import Path
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, RedirectResponse, Response
from pydantic import BaseModel, Field
from zipfile import BadZipFile

from . import game_library as library
from .core.security import ARGUS_SESSION_COOKIE
from .services.admin_service import token_digest
from .tavern import GRANT_COOKIE, require_active_game_session, require_tavern_access

PREFIX = "/tavern/hub"
router = APIRouter(include_in_schema=False)
protected = APIRouter(dependencies=[Depends(require_tavern_access)])
PUBLIC_DIR = Path(__file__).with_name("game_hub_assets")
TAVERN_PACKAGE = Path(__file__).resolve().parents[2] / "tavern" / "package.json"
TICKET_KEY = secrets.token_bytes(32)
TICKET_PATTERN = re.compile(r"(\d{1,12})\.([0-9a-f]{64})\.([0-9a-f]{64})")
logger = logging.getLogger(__name__)

PRIVATE_HEADERS = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}
HUB_CSP = (
    "default-src 'self'; frame-ancestors 'none'; "
    "base-uri 'none'; object-src 'none'; form-action 'none'"
)
GAME_CSP = (
    "sandbox allow-scripts; default-src 'none'; "
    "script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
    "img-src data: blob:; media-src data: blob:; font-src data: blob:; "
    "frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
)


def require_game_manager(
    request: Request,
    role: str = Depends(require_tavern_access),
) -> None:
    if role != "root":
        raise HTTPException(403, "Недостаточно прав для управления играми")
    origin = request.headers.get("origin")
    if (
        request.headers.get("sec-fetch-site") not in (None, "same-origin")
        or (origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}")
    ):
        raise HTTPException(403, "Запрос должен исходить из АРГУСа")


def _manager_call(function, *args):
    try:
        return function(*args)
    except FileNotFoundError as error:
        raise HTTPException(404) from error
    except library.GameFormatError as error:
        raise HTTPException(400, str(error)) from error
    except OSError as error:
        logger.exception("Ошибка хранилища игровых файлов")
        raise HTTPException(503, "Файл не удалось обработать на сервере") from error


def _clean(value: str | None, label: str) -> str | None:
    if value is None:
        return None
    value = value.strip()
    if value and not value.isprintable():
        raise HTTPException(400, f"{label} содержит недопустимые символы")
    return value or None


def _builtin_version() -> str | None:
    try:
        return json.loads(TAVERN_PACKAGE.read_text(encoding="utf-8")).get("version")
    except (OSError, ValueError):
        return None


class GameDetails(BaseModel):
    title: str = Field(max_length=120)
    version: str | None = Field(default=None, max_length=64)


@protected.get("")
@protected.get("/")
async def hub_page():
    return FileResponse(
        PUBLIC_DIR / "index.html",
        headers={**PRIVATE_HEADERS, "Content-Security-Policy": HUB_CSP},
    )


@protected.get("/assets/{name}")
async def hub_asset(name: str):
    if name not in ("hub.css", "hub.js"):
        raise HTTPException(404)
    media_type = "text/css" if name.endswith(".css") else "text/javascript"
    return FileResponse(PUBLIC_DIR / name, media_type=media_type, headers=PRIVATE_HEADERS)


@protected.get("/catalog")
async def catalog(response: Response, role: str = Depends(require_tavern_access)):
    games = await run_in_threadpool(_manager_call, library.list_games)
    builtin_version = await run_in_threadpool(_builtin_version)
    response.headers.update(PRIVATE_HEADERS)
    return {"can_manage": role == "root", "games": games, "builtin_version": builtin_version}


async def _upload(request: Request, filename: str, game_id: UUID | None, title, version):
    if request.headers.get("content-type") != "application/octet-stream":
        raise HTTPException(415, "Ожидается HTML-файл или ZIP-архив")
    is_zip = filename.lower().endswith(".zip")
    max_size = library.ZIP_LIMIT if is_zip else library.HTML_LIMIT
    payload = bytearray()
    async for chunk in request.stream():
        if len(payload) + len(chunk) > max_size:
            raise HTTPException(413, f"Максимальный размер файла — {max_size // 1024**2} МБ")
        payload.extend(chunk)
    info, content = await run_in_threadpool(_manager_call, library.prepare_game, filename, bytes(payload))
    return await run_in_threadpool(
        _manager_call, library.save_game, game_id, info, content,
        _clean(title, "Название"), _clean(version, "Версия"),
    )


@protected.post("/catalog", status_code=201, dependencies=[Depends(require_game_manager)])
async def upload_game(
    request: Request, response: Response, filename: str = Query(max_length=125),
    title: str | None = Query(default=None, max_length=120),
    version: str | None = Query(default=None, max_length=64),
):
    game = await _upload(request, filename, None, title, version)
    response.headers.update(PRIVATE_HEADERS)
    return game


@protected.put("/catalog/{game_id}", dependencies=[Depends(require_game_manager)])
async def replace_game(
    game_id: UUID, request: Request, response: Response, filename: str = Query(max_length=125),
    title: str | None = Query(default=None, max_length=120),
    version: str | None = Query(default=None, max_length=64),
):
    game = await _upload(request, filename, game_id, title, version)
    response.headers.update(PRIVATE_HEADERS)
    return game


@protected.patch("/catalog/{game_id}", dependencies=[Depends(require_game_manager)])
async def edit_game(game_id: UUID, details: GameDetails, response: Response):
    title = _clean(details.title, "Название")
    if title is None:
        raise HTTPException(400, "Введите название игры")
    game = await run_in_threadpool(
        _manager_call, library.edit_game, game_id, title, _clean(details.version, "Версия"),
    )
    response.headers.update(PRIVATE_HEADERS)
    return game


@protected.delete("/catalog/{game_id}", status_code=204, dependencies=[Depends(require_game_manager)])
async def delete_game(game_id: UUID):
    await run_in_threadpool(_manager_call, library.remove_game, game_id)
    return Response(status_code=204, headers=PRIVATE_HEADERS)


def _ticket_signature(game_id: UUID, revision: str, expiry: str, session_hash: str) -> str:
    value = f"{game_id}:{revision}:{expiry}:{session_hash}".encode()
    return hmac.new(TICKET_KEY, value, hashlib.sha256).hexdigest()


@protected.get("/play/{game_id}")
async def play_game(game_id: UUID, request: Request):
    info = await run_in_threadpool(_manager_call, library.get_game, game_id)
    if info["kind"] == "zip":
        # The sandbox has an opaque origin, so its module and fetch requests cannot use app cookies.
        # Authorize only this immutable revision and recheck the account on every asset request.
        expiry = request.cookies[GRANT_COOKIE].split(".", 1)[0]
        session_hash = token_digest(request.cookies[ARGUS_SESSION_COOKIE])
        revision = info["revision"]
        signature = _ticket_signature(game_id, revision, expiry, session_hash)
        return RedirectResponse(
            f"{PREFIX}/files/{game_id}/{revision}/{expiry}.{session_hash}.{signature}/{quote(info['entry'])}",
            status_code=302, headers=PRIVATE_HEADERS,
        )
    html = await run_in_threadpool(_manager_call, library.payload_path(game_id, info).read_bytes)
    return Response(html, media_type="text/html", headers={**PRIVATE_HEADERS, "Content-Security-Policy": GAME_CSP})


def _archive_csp(source: str) -> str:
    return (
        "sandbox allow-scripts; default-src 'none'; "
        f"script-src 'unsafe-inline' 'wasm-unsafe-eval' {source}; "
        f"style-src 'unsafe-inline' {source}; connect-src {source}; "
        f"img-src data: blob: {source}; media-src data: blob: {source}; font-src data: blob: {source}; "
        "worker-src blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
    )


@router.get(PREFIX + "/files/{game_id}/{revision}/{ticket}/{resource:path}")
async def archive_asset(game_id: UUID, revision: str, ticket: str, resource: str, request: Request):
    match = TICKET_PATTERN.fullmatch(ticket)
    if not match or not re.fullmatch(r"[a-f0-9]{32}", revision):
        raise HTTPException(404, headers=PRIVATE_HEADERS)
    expiry, session_hash, signature = match.groups()
    if int(expiry) <= time.time() or not hmac.compare_digest(
        signature, _ticket_signature(game_id, revision, expiry, session_hash),
    ):
        raise HTTPException(404, headers=PRIVATE_HEADERS)
    await require_active_game_session(session_hash)
    try:
        payload = await run_in_threadpool(library.read_zip_asset, game_id, revision, resource)
    except (FileNotFoundError, KeyError, BadZipFile, library.GameFormatError) as error:
        raise HTTPException(404, headers=PRIVATE_HEADERS) from error
    media_type = mimetypes.guess_type(resource)[0] or "application/octet-stream"
    source = f"{request.url.scheme}://{request.url.netloc}{PREFIX}/files/{game_id}/{revision}/{ticket}/"
    headers = {
        **PRIVATE_HEADERS, "Content-Security-Policy": _archive_csp(source),
        "Access-Control-Allow-Origin": "null", "Cross-Origin-Resource-Policy": "cross-origin",
    }
    return Response(payload, media_type=media_type, headers=headers)


router.include_router(protected, prefix=PREFIX)
