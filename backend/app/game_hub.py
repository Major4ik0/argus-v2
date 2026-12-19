import asyncio
from . import profile_api, game_profiles, game_ratings
import json
import logging
import mimetypes
import re
from html import escape
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse, Response
from pydantic import BaseModel, Field
from zipfile import BadZipFile

from . import game_library as library
from .game_hub_ui import ASSETS as PUBLIC_DIR, game_page
from .game_permissions import can_manage_games
from .tavern import require_tavern_access, require_tavern_manager_session

PREFIX = "/tavern/hub"
router = APIRouter(include_in_schema=False)
protected = APIRouter(dependencies=[Depends(require_tavern_access)])
TAVERN_PACKAGE = Path(__file__).resolve().parents[2] / "tavern" / "package.json"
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


def check_management_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if (
        request.headers.get("sec-fetch-site") not in (None, "same-origin")
        or (origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}")
    ):
        raise HTTPException(403, "Запрос должен исходить из АРГУСа")


management = APIRouter(dependencies=[Depends(require_tavern_manager_session), Depends(check_management_origin)])


def require_game_manager(request: Request, role: str = Depends(require_tavern_access)) -> None:
    if not can_manage_games(role):
        raise HTTPException(403, "Недостаточно прав для управления играми")
    check_management_origin(request)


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
async def hub_page(request: Request, role: str = Depends(require_tavern_access)):
    cs = getattr(request.app.state, "cs", None)
    return game_page("index.html", {**PRIVATE_HEADERS, "Content-Security-Policy": HUB_CSP},
                     cs_available=bool(cs and cs[2].returncode is None), tavern_editor=can_manage_games(role))


@protected.get("/assets/{name}")
async def hub_asset(name: str):
    if name not in ("hub.css", "hub.js"):
        raise HTTPException(404)
    media_type = "text/css" if name.endswith(".css") else "text/javascript"
    return FileResponse(PUBLIC_DIR / name, media_type=media_type, headers=PRIVATE_HEADERS)


@protected.get("/profile")
async def own_profile(request: Request):
    uid = request.state.game_account["id"]
    result = await asyncio.to_thread(game_profiles.get, uid)
    return Response(json.dumps(result),media_type="application/json",headers=PRIVATE_HEADERS)


@protected.post("/profile", dependencies=[Depends(check_management_origin)])
async def edit_profile(request: Request, body: profile_api.Action):
    uid = request.state.game_account["id"]
    return await profile_api.act(uid,uid,body)


@protected.get("/ratings", dependencies=[Depends(profile_api.identity)])
async def ratings(request: Request, response: Response):
    response.headers.update(PRIVATE_HEADERS)
    games = await asyncio.to_thread(library.list_games)
    return await asyncio.to_thread(game_ratings.boards,request.state.game_account["id"],games)


@protected.get("/catalog")
async def catalog(response: Response, role: str = Depends(require_tavern_access)):
    games = await run_in_threadpool(_manager_call, library.list_games)
    builtin_version = await run_in_threadpool(_builtin_version)
    response.headers.update(PRIVATE_HEADERS)
    return {"can_manage": can_manage_games(role), "games": games, "builtin_version": builtin_version}


@management.get("/catalog")
async def manage_catalog(response: Response):
    return await catalog(response, "root")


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


@management.post("/catalog", status_code=201)
@protected.post("/catalog", status_code=201, dependencies=[Depends(require_game_manager)])
async def upload_game(
    request: Request, response: Response, filename: str = Query(max_length=125),
    title: str | None = Query(default=None, max_length=120),
    version: str | None = Query(default=None, max_length=64),
):
    game = await _upload(request, filename, None, title, version)
    response.headers.update(PRIVATE_HEADERS)
    return game


@management.put("/catalog/{game_id}")
@protected.put("/catalog/{game_id}", dependencies=[Depends(require_game_manager)])
async def replace_game(
    game_id: UUID, request: Request, response: Response, filename: str = Query(max_length=125),
    title: str | None = Query(default=None, max_length=120),
    version: str | None = Query(default=None, max_length=64),
):
    game = await _upload(request, filename, game_id, title, version)
    response.headers.update(PRIVATE_HEADERS)
    return game


@management.patch("/catalog/{game_id}")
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


@management.delete("/catalog/{game_id}", status_code=204)
@protected.delete("/catalog/{game_id}", status_code=204, dependencies=[Depends(require_game_manager)])
async def delete_game(game_id: UUID):
    await run_in_threadpool(_manager_call, library.remove_game, game_id)
    return Response(status_code=204, headers=PRIVATE_HEADERS)


ZIP_CSP = (
    "sandbox allow-scripts; default-src 'none'; "
    "script-src 'unsafe-inline' 'wasm-unsafe-eval' blob: data:; "
    "style-src 'unsafe-inline' blob: data:; img-src blob: data:; "
    "media-src blob: data:; font-src blob: data:; connect-src blob: data:; worker-src blob:; "
    "frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
)


def zip_player(info: dict, view: str) -> HTMLResponse:
    entry = escape(info["entry"], quote=True)
    revision = escape(info["revision"], quote=True)
    runtime = (PUBLIC_DIR / "zip-runtime.js").read_text(encoding="utf-8")
    modules = (PUBLIC_DIR / "vendor" / "es-module-shims-2.8.4.js").read_text(encoding="utf-8")
    return HTMLResponse(
        f'<!doctype html><html lang="ru" data-entry="{entry}" data-revision="{revision}" data-view="{view}">'
        '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>Игра</title></head><body><p role="status">Загружаем игру…</p>'
        f'<script>{runtime}</script><script>{modules}</script><script>startArgusZip()</script></body></html>',
        headers={**PRIVATE_HEADERS, "Content-Security-Policy": ZIP_CSP},
    )


@protected.get("/play/{game_id}", dependencies=[Depends(profile_api.identity)])
async def play_game(game_id: UUID, request: Request, view: str = Query("", pattern=r"^(?:[a-f0-9]{32})?$")):
    info = await run_in_threadpool(_manager_call, library.get_game, game_id)
    if request.headers.get("sec-fetch-dest") == "document":
        return RedirectResponse(f"{PREFIX}/?play={game_id}", headers=PRIVATE_HEADERS)
    if info["kind"] == "zip":
        return await run_in_threadpool(zip_player, info, view)
    html = await run_in_threadpool(_manager_call, library.payload_path(game_id, info).read_bytes)
    return Response(html, media_type="text/html", headers={**PRIVATE_HEADERS, "Content-Security-Policy": GAME_CSP})


@protected.get("/zip-files/{game_id}/{revision}/{resource:path}", dependencies=[Depends(profile_api.identity)])
async def archive_asset(game_id: UUID, revision: str, resource: str):
    if not re.fullmatch(r"[a-f0-9]{32}", revision):
        raise HTTPException(404, headers=PRIVATE_HEADERS)
    try:
        payload = await run_in_threadpool(library.read_zip_asset, game_id, revision, resource)
    except (FileNotFoundError, KeyError, BadZipFile, library.GameFormatError) as error:
        raise HTTPException(404, headers=PRIVATE_HEADERS) from error
    media_type = mimetypes.guess_type(resource)[0] or "application/octet-stream"
    return Response(payload, media_type=media_type, headers={
        **PRIVATE_HEADERS,
        "Content-Disposition": "attachment",
        "Content-Security-Policy": "sandbox; default-src 'none'; frame-ancestors 'none'",
        "Cross-Origin-Resource-Policy": "same-origin",
    })


@router.get(PREFIX + "/files/{resource:path}")
async def retired_archive_link(resource: str):
    raise HTTPException(404, headers=PRIVATE_HEADERS)


router.include_router(management, prefix=PREFIX + "/manage")
router.include_router(protected, prefix=PREFIX)
