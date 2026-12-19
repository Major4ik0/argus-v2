import asyncio
import contextlib
import logging
import sqlite3
import struct
import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from .. import game_manager, profile_api
from ..game_hub import check_management_origin
from ..tavern import require_tavern_access
from . import skins

router = APIRouter()
players = APIRouter(
    dependencies=[Depends(require_tavern_access), Depends(profile_api.identity)]
)


async def root_session(
    request: Request,
    uid=Depends(game_manager.profile_admin),
    actor=Depends(game_manager.active_root),
):
    request.state.game_account = {"id": uid, "username": actor.username}


def mutation_origin(request:Request):
    if request.method not in ("GET","HEAD"):
        check_management_origin(request)


admin = APIRouter(
    prefix="/manage",
    dependencies=[Depends(root_session), Depends(mutation_origin)],
)
decoder = asyncio.Lock()
logger = logging.getLogger(__name__)


@contextlib.contextmanager
def catalog(write=False):
    try:
        with skins.connection(write) as db:
            yield db
    except (OSError, sqlite3.Error) as error:
        logger.warning("Хранилище скинов недоступно: %s", type(error).__name__)
        raise HTTPException(503, "Хранилище скинов временно недоступно") from error
    except (KeyError, ValueError) as error:
        raise HTTPException(400, "Недопустимый скин или исчерпана квота") from error


def audit(db, request, action, key):
    db.execute(
        "INSERT INTO audit(actor,action,skin) VALUES(?,?,?)",
        (request.state.game_account["id"], action, key),
    )


@players.get("/skins")
def gallery(request: Request):
    with catalog() as db:
        return dict(
            skins=skins.listing(db),
            selected=skins.selected(db, request.state.game_account["id"]),
        )


class Choice(BaseModel):
    skin: str = Field(max_length=64)


@players.put("/skin", dependencies=[Depends(check_management_origin)])
def choose(request: Request, body: Choice):
    with catalog(True) as db:
        skins.choose(db, request.state.game_account["id"], body.skin)
    return {}


@players.get("/texture/{version}/{size}")
def texture(version: str, size: str):
    if size not in ("thumb", "texture"):
        raise HTTPException(404)
    with catalog() as db:
        row = db.execute(
            f"SELECT {size} FROM images JOIN skins USING(hash) WHERE hash=? AND enabled LIMIT 1",
            (version,),
        ).fetchone()
        if not row:
            raise HTTPException(404)
        return Response(
            bytes(row[0]),
            media_type="image/png",
            headers={
                "Cache-Control": "private,max-age=31536000,immutable",
                "X-Content-Type-Options": "nosniff",
            },
        )


@admin.get("/")
def management():
    return FileResponse(Path(__file__).with_name("assets") / "skins.html")


@admin.get("/skins")
def items():
    with catalog() as db:
        return dict(
            skins=skins.listing(db, True),
            bytes=skins.usage(db),
            quota=skins.QUOTA,
            revision=game_manager.settings.revision,
            policy=game_manager.settings.arena,
        )


@admin.put("/policy")
async def policy(request: Request, body: game_manager.Arena, revision: int):
    from types import SimpleNamespace

    async with game_manager.lock:
        current = game_manager.settings
        if current.revision != revision:
            raise HTTPException(409, "Обновите настройки")
        await game_manager.persist(
            current.model_copy(update={"arena": body}),
            SimpleNamespace(username=request.state.game_account["username"]),
        )
    return {}


@admin.get("/source/{version}")
def source(version:str):
    with catalog() as db:
        row=db.execute("SELECT texture FROM images WHERE hash=?",(version,)).fetchone()
        if not row: raise HTTPException(404)
        return Response(bytes(row[0]),media_type="image/png")


@admin.get("/preview/{version}")
def preview(version: str):
    with catalog() as db:
        row = db.execute("SELECT thumb FROM images WHERE hash=?", (version,)).fetchone()
        if not row:
            raise HTTPException(404)
        return Response(bytes(row[0]), media_type="image/png")


class Details(BaseModel):
    title: str = Field(min_length=1, max_length=64)
    enabled: bool


@admin.put("/skins/{key}")
def edit(request: Request, key: str, body: Details):
    with catalog(True) as db:
        if not db.execute(
            "UPDATE skins SET title=?,enabled=? WHERE id=?",
            (body.title, body.enabled, key),
        ).rowcount:
            raise HTTPException(404)
        audit(db, request, "edit", key)
    return {}


@admin.delete("/skins/{key}")
def remove(request: Request, key: str):
    with catalog(True) as db:
        skins.delete(db, key)
        audit(db, request, "delete", key)
    return {}


@admin.post("/restore/{key}")
def restore(request: Request, key: str):
    with catalog(True) as db:
        skins.restore(db, None if key == "all" else key)
        audit(db, request, "restore", key)
    return {}


@admin.put("/accounts/{uid}")
def assign(request: Request, uid: int, body: Choice):
    with catalog(True) as db:
        skins.choose(db, uid, body.skin)
        audit(db, request, f"assign:{uid}", body.skin)
    return {}


@admin.post("/upload")
async def upload(
    request: Request,
    title: str,
    key: str = "",
    zoom: float = 1,
    cx: float = 0.5,
    cy: float = 0.5,
    preview_only: bool = False,
):
    if not 1 <= len(title.strip()) <= 64:
        raise HTTPException(400, "Укажите название до 64 символов")
    if decoder.locked():
        raise HTTPException(429, "Декодер занят")
    async with decoder:
        raw = bytearray()
        async with asyncio.timeout(20):
            async for chunk in request.stream():
                if len(raw) + len(chunk) > 10 << 20:
                    raise HTTPException(413, "Файл больше 10 МиБ")
                raw.extend(chunk)
        proc = await asyncio.create_subprocess_exec(
            sys.executable,
            "-I",
            str(Path(__file__).with_name("decode.py")),
            str(zoom),
            str(cx),
            str(cy),
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            output, _ = await asyncio.wait_for(proc.communicate(raw), 6)
            if proc.returncode or len(output) < 4:
                raise HTTPException(422, "Не удалось декодировать изображение")
        except TimeoutError:
            raise HTTPException(422, "Превышено время обработки")
        finally:
            if proc.returncode is None:
                proc.kill()
                await proc.wait()
        n = struct.unpack(">I", output[:4])[0]

        if preview_only:
            return Response(output[4+n:],media_type="image/png",headers={"Cache-Control":"no-store"})

        def save():
            with catalog(True) as db:
                if (
                    key
                    and not db.execute(
                        "SELECT 1 FROM skins WHERE id=?", (key,)
                    ).fetchone()
                ):
                    raise HTTPException(404)
                item = skins.put(
                    db,
                    key or skins.new_id(),
                    title.strip(),
                    output[4 : 4 + n],
                    output[4 + n :],
                )
                audit(db, request, "upload", item)
                return {"id": item}

        return await asyncio.to_thread(save)


router.include_router(players)
router.include_router(admin)
