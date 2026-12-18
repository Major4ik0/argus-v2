import asyncio
import sqlite3
import time
from collections import OrderedDict
from fastapi import HTTPException, Request
from pydantic import BaseModel, Field
from . import game_profiles as profiles


# One ASGI loop. Only cache public identity after the live access check.
_identities = OrderedDict()
_epoch = 0


class Action(BaseModel):
    action: str
    revision: int
    name: str = Field("",max_length=64)
    reason: str = Field("",max_length=300)
    request_id: int | None = None


async def identity(request: Request):
    user=getattr(request.state,"game_account",None)
    if not user or not user.get("id"):
        raise HTTPException(403)
    key = (profiles.DB, user["id"])
    cached = _identities.get(key)
    if cached and cached[0] > time.monotonic():
        _identities.move_to_end(key)
        return cached[1]
    version = _epoch
    result = await asyncio.to_thread(profiles.identity, user["id"])
    if result and version == _epoch:
        _identities[key] = (time.monotonic() + 5, result)
        if len(_identities) > 512:
            _identities.popitem(last=False)
    if not result:
        raise HTTPException(403,"Сначала выберите ник в разделе «Игры»")
    return result


async def act(uid,actor,body,root=False):
    try:
        global _epoch
        try:
            return await asyncio.to_thread(profiles.change,uid,actor,**body.model_dump(),root=root)
        finally:
            _epoch += 1
            _identities.pop((profiles.DB,uid),None)
    except PermissionError:
        raise HTTPException(403)
    except sqlite3.IntegrityError:
        raise HTTPException(409,"Ник занят или заявка уже существует")
    except ValueError as exc:
        raise HTTPException(409,str(exc))

