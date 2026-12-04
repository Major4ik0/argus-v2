import logging
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, Response

from .tavern import require_tavern_access

router = APIRouter(
    prefix="/tavern/hub",
    dependencies=[Depends(require_tavern_access)],
    include_in_schema=False,
)
PUBLIC_DIR = Path(__file__).with_name("game_hub_assets")
DATA_DIR = Path(os.environ.get(
    "ARGUS_HTML_GAMES_DIR", Path(__file__).resolve().parents[1] / "data" / "html-games",
))
MAX_GAME_BYTES = 10 * 1024 * 1024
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


def _read_catalog() -> list[dict[str, str]]:
    entries = []
    for metadata in DATA_DIR.glob("*/title.txt"):
        try:
            game_id = UUID(metadata.parent.name)
        except ValueError:
            continue
        if str(game_id) != metadata.parent.name:
            continue
        try:
            title = metadata.read_text(encoding="utf-8")
            modified = metadata.stat().st_mtime_ns
        except FileNotFoundError:
            continue
        entries.append((modified, str(game_id), title))
    entries.sort(reverse=True)
    return [{"id": game_id, "title": title} for _, game_id, title in entries]


def _store_game(game_id: UUID, title: str, html: str) -> None:
    DATA_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
    with TemporaryDirectory(dir=DATA_DIR, prefix=".upload-") as directory:
        staged = Path(directory) / "game"
        staged.mkdir(mode=0o700)
        (staged / "title.txt").write_text(title, encoding="utf-8")
        (staged / "index.html").write_text(html, encoding="utf-8")
        staged.rename(DATA_DIR / str(game_id))


def _remove_game(game_id: UUID) -> None:
    # Remove it from the catalog as a unit before cleaning up its files.
    with TemporaryDirectory(dir=DATA_DIR, prefix=".delete-") as directory:
        (DATA_DIR / str(game_id)).rename(Path(directory) / "game")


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


@router.get("")
@router.get("/")
async def hub_page():
    return FileResponse(
        PUBLIC_DIR / "index.html",
        headers={**PRIVATE_HEADERS, "Content-Security-Policy": HUB_CSP},
    )


@router.get("/assets/{name}")
async def hub_asset(name: str):
    if name not in ("hub.css", "hub.js"):
        raise HTTPException(404)
    media_type = "text/css" if name.endswith(".css") else "text/javascript"
    return FileResponse(PUBLIC_DIR / name, media_type=media_type, headers=PRIVATE_HEADERS)


@router.get("/catalog")
async def catalog(
    response: Response,
    role: str = Depends(require_tavern_access),
):
    games = await run_in_threadpool(_read_catalog)
    response.headers.update(PRIVATE_HEADERS)
    return {"can_manage": role == "root", "games": games}


@router.post("/catalog", status_code=201, dependencies=[Depends(require_game_manager)])
async def upload_game(
    request: Request,
    response: Response,
    filename: str = Query(max_length=125),
):
    title = filename[:-5].strip()
    if (
        not filename.lower().endswith(".html") or not title
        or any(c in "/\\" or not c.isprintable() for c in title)
    ):
        raise HTTPException(400, "Выберите файл с расширением .html")
    if request.headers.get("content-type") != "application/octet-stream":
        raise HTTPException(415, "Ожидается HTML-файл")

    payload = bytearray()
    async for chunk in request.stream():
        if len(payload) + len(chunk) > MAX_GAME_BYTES:
            raise HTTPException(413, "Максимальный размер файла — 10 МБ")
        payload.extend(chunk)
    try:
        html = payload.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise HTTPException(400, "Сохраните HTML-файл в кодировке UTF-8") from error
    if not html.strip() or "\0" in html:
        raise HTTPException(400, "HTML-файл пуст или повреждён")

    game_id = uuid4()
    try:
        await run_in_threadpool(_store_game, game_id, title, html)
    except OSError as error:
        logger.exception("Не удалось сохранить HTML-игру %s", game_id)
        raise HTTPException(503, "Файл не удалось сохранить на сервере") from error
    response.headers.update(PRIVATE_HEADERS)
    return {"id": game_id, "title": title}


@router.delete("/catalog/{game_id}", status_code=204, dependencies=[Depends(require_game_manager)])
async def delete_game(game_id: UUID):
    try:
        await run_in_threadpool(_remove_game, game_id)
    except FileNotFoundError as error:
        raise HTTPException(404) from error
    except OSError as error:
        logger.exception("Не удалось удалить HTML-игру %s", game_id)
        raise HTTPException(503, "Файл не удалось удалить с сервера") from error
    return Response(status_code=204, headers=PRIVATE_HEADERS)


@router.get("/play/{game_id}")
async def play_game(game_id: UUID):
    try:
        html = await run_in_threadpool((DATA_DIR / str(game_id) / "index.html").read_bytes)
    except FileNotFoundError as error:
        raise HTTPException(404, headers=PRIVATE_HEADERS) from error
    return Response(
        html,
        media_type="text/html",
        headers={**PRIVATE_HEADERS, "Content-Security-Policy": GAME_CSP},
    )
