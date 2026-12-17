import asyncio
import sqlite3
from fastapi import HTTPException, Request
from pydantic import BaseModel, Field
from . import game_profiles as profiles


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
    result=await asyncio.to_thread(profiles.identity,user["id"])
    if not result:
        raise HTTPException(403,"Сначала выберите ник в разделе «Игры»")
    return result


async def act(uid,actor,body,root=False):
    try:
        return await asyncio.to_thread(profiles.change,uid,actor,**body.model_dump(),root=root)
    except PermissionError:
        raise HTTPException(403)
    except sqlite3.IntegrityError:
        raise HTTPException(409,"Ник занят или заявка уже существует")
    except ValueError as exc:
        raise HTTPException(409,str(exc))

