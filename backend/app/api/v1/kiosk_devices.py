"""One-time enrolment. Device credentials are independent of operator sessions."""
import asyncio
import hashlib
import secrets
from uuid import UUID

import cv2
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from ...core.config import settings
from ...core.database import db_connection, get_db_connection
from ...core.security import require_permission
from ...services.audit_service import log_audit_event

router = APIRouter(prefix="/devices")
manage = require_permission("can_manage_kiosk")
COOKIE = "argus_display"
DAYS = 90


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


class Enrolment(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    video: bool = False
    photos: bool = False


class Pairing(BaseModel):
    code: str = Field(min_length=1, max_length=64)


@router.post("")
async def issue(body: Enrolment, request: Request, response: Response,
                actor=Depends(manage), conn=Depends(get_db_connection)):
    name = body.name.strip()
    if not name or ((body.video or body.photos) and not actor.has_permission("tab_camera")):
        raise HTTPException(403 if name else 400, "Проверьте название и права на камеру")
    code = secrets.token_hex(10).upper()
    row = await conn.fetchrow("""
        INSERT INTO public.argus_kiosks(name, created_by, code_digest, expires_at, video, photos)
        VALUES ($1,$2,$3,now()+interval '10 minutes',$4,$5) RETURNING id,expires_at
    """, name, actor.username, digest(code), body.video, body.photos)
    await log_audit_event(conn, request=request, actor=actor, action_type="KIOSK_ISSUE",
                          entity_type="kiosk_device", entity_id=str(row["id"]), details=body.model_dump())
    response.headers["Cache-Control"] = "no-store"
    return {**row, "code": "-".join(code[i:i+5] for i in range(0, 20, 5))}


@router.get("")
async def devices(response: Response, actor=Depends(manage), conn=Depends(get_db_connection)):
    response.headers["Cache-Control"] = "no-store"
    rows = await conn.fetch("""
        SELECT id,name,created_by,created_at,paired_at,last_seen,expires_at,video,photos,
          CASE WHEN revoked_at IS NOT NULL THEN 'revoked' WHEN expires_at<=now() THEN 'expired'
               WHEN paired_at IS NULL THEN 'pending' ELSE 'active' END AS status
        FROM public.argus_kiosks ORDER BY created_at DESC
    """)
    return [dict(row) for row in rows]


@router.post("/pair")
async def pair(body: Pairing, request: Request, response: Response, conn=Depends(get_db_connection)):
    if settings.is_prod and request.url.scheme != "https":
        raise HTTPException(403, "Требуется HTTPS")
    code = body.code.replace("-", "").replace(" ", "").upper()
    token = secrets.token_urlsafe(32)
    row = await conn.fetchrow("""
        UPDATE public.argus_kiosks SET code_digest=NULL, token_digest=$2, paired_at=now(),
            last_seen=now(), expires_at=now()+make_interval(days=>$3)
        WHERE code_digest=$1 AND revoked_at IS NULL AND expires_at>now() AND paired_at IS NULL
        RETURNING id,name
    """, digest(code), digest(token), DAYS)
    if not row:
        raise HTTPException(400, "Код неверный, уже использован или истёк")
    await log_audit_event(conn, request=request, action_type="KIOSK_PAIRED",
                          entity_type="kiosk_device", entity_id=str(row["id"]))
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(COOKIE, token, max_age=DAYS*86400, httponly=True,
                        secure=settings.is_prod or request.url.scheme == "https",
                        samesite="strict", path="/api/v1/kiosk")
    return {"name": row["name"]}


@router.delete("/{device_id}")
async def revoke(device_id: UUID, request: Request, actor=Depends(manage), conn=Depends(get_db_connection)):
    changed = await conn.fetchval("""
        UPDATE public.argus_kiosks SET revoked_at=now(),code_digest=NULL,token_digest=NULL
        WHERE id=$1 AND revoked_at IS NULL RETURNING id
    """, device_id)
    if not changed:
        raise HTTPException(404)
    await log_audit_event(conn, request=request, actor=actor, action_type="KIOSK_REVOKED",
                          entity_type="kiosk_device", entity_id=str(device_id))
    return {"revoked": True}


async def lookup(request, conn, touch=False):
    token = request.cookies.get(COOKIE)
    if not token or len(token) != 43:
        return None
    row = await conn.fetchrow("""
        SELECT id,name,video,photos FROM public.argus_kiosks
        WHERE token_digest=$1 AND revoked_at IS NULL AND expires_at>now()
    """, digest(token))
    if row and touch:
        await conn.execute("""
            UPDATE public.argus_kiosks SET last_seen=now()
            WHERE id=$1 AND last_seen<now()-interval '1 minute'
        """, row["id"])
    return row


async def valid(request, video=False):
    async with db_connection() as conn:
        row = await lookup(request, conn)
    return bool(row and (not video or row["video"]))


def thumbnail(raw):
    image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_REDUCED_COLOR_4)
    if image is None:
        raise HTTPException(404)
    scale = min(1, 128 / max(image.shape[:2]))
    if scale < 1:
        image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    ok, output = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, 78])
    if not ok:
        raise HTTPException(404)
    return output.tobytes()


@router.get("/avatar/{teacher_id}")
async def avatar(teacher_id: int, request: Request, conn=Depends(get_db_connection)):
    device = await lookup(request, conn)
    if not device or not device["photos"]:
        raise HTTPException(403)
    raw = await conn.fetchval("""
        SELECT photo_data FROM public.teacher_photos WHERE teacher_id=$1 AND is_primary
          AND octet_length(photo_data) BETWEEN 1 AND 8388608 ORDER BY created_at DESC LIMIT 1
    """, teacher_id)
    if not raw:
        raise HTTPException(404)
    return Response(await asyncio.to_thread(thumbnail, raw), media_type="image/jpeg",
                    headers={"Cache-Control": "private, no-store"})
