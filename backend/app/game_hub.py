from pathlib import Path
from uuid import UUID, uuid4

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse, Response

from .core.database import get_db_connection
from .tavern import require_tavern_access

router = APIRouter(
    prefix="/tavern/hub",
    dependencies=[Depends(require_tavern_access)],
    include_in_schema=False,
)
PUBLIC_DIR = Path(__file__).with_name("game_hub_assets")
MAX_GAME_BYTES = 10 * 1024 * 1024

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


async def ensure_game_hub_tables(conn: asyncpg.Connection) -> None:
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS public.argus_html_games (
            id UUID PRIMARY KEY,
            title VARCHAR(120) NOT NULL,
            html TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    """)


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
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    games = await conn.fetch("""
        SELECT id, title FROM public.argus_html_games
        ORDER BY created_at DESC, id;
    """)
    response.headers.update(PRIVATE_HEADERS)
    return {"can_manage": role == "root", "games": [dict(row) for row in games]}


@router.post("/catalog", status_code=201, dependencies=[Depends(require_game_manager)])
async def upload_game(
    request: Request,
    response: Response,
    filename: str = Query(max_length=125),
    conn: asyncpg.Connection = Depends(get_db_connection),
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
    await conn.execute(
        "INSERT INTO public.argus_html_games (id, title, html) VALUES ($1, $2, $3);",
        game_id, title, html,
    )
    response.headers.update(PRIVATE_HEADERS)
    return {"id": game_id, "title": title}


@router.delete("/catalog/{game_id}", status_code=204, dependencies=[Depends(require_game_manager)])
async def delete_game(game_id: UUID, conn: asyncpg.Connection = Depends(get_db_connection)):
    deleted = await conn.fetchval(
        "DELETE FROM public.argus_html_games WHERE id = $1 RETURNING id;", game_id,
    )
    if deleted is None:
        raise HTTPException(404)
    return Response(status_code=204, headers=PRIVATE_HEADERS)


@router.get("/play/{game_id}")
async def play_game(game_id: UUID, conn: asyncpg.Connection = Depends(get_db_connection)):
    html = await conn.fetchval(
        "SELECT html FROM public.argus_html_games WHERE id = $1;", game_id,
    )
    if html is None:
        raise HTTPException(404)
    return Response(
        html,
        media_type="text/html",
        headers={**PRIVATE_HEADERS, "Content-Security-Policy": GAME_CSP},
    )
