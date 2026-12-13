# -*- coding: utf-8 -*-
import os
import time
import uuid
from typing import List, Optional
import cv2
import numpy as np
import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile, File, status
from fastapi.responses import Response
from pydantic import BaseModel

from ...core import database as db_module
from ...core.database import get_db_connection
from ...core.security import AuthenticatedUser, require_permission
from ...services.audit_service import log_audit_event
from ...services.camera import camera_service
from ...services.face_quality import validate_teacher_photo_candidate
from ...services.pg_event_bus import CHANNEL_BIOMETRICS_SYNC, publish_pg_notify

router = APIRouter()

# Директория для сохранения фотографий преподавателей
BASE_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
UPLOAD_DIR = os.path.join(BASE_BACKEND_DIR, "uploads")
TEACHERS_UPLOADS_DIR = os.path.join(UPLOAD_DIR, "teachers")
os.makedirs(TEACHERS_UPLOADS_DIR, exist_ok=True)


class TeacherPhotoItem(BaseModel):
    id: int
    url: str
    is_primary: bool
    created_at: str


class PhotoActionResponse(BaseModel):
    success: bool
    message: str


def format_photo_url(file_path: str) -> str:
    """Формирование гарантированно проксируемого URL через /api/v1/uploads."""
    if not file_path:
        return ""
    if file_path.startswith("http://") or file_path.startswith("https://"):
        return file_path
    if file_path.startswith("/api/v1/uploads/"):
        return file_path
    if file_path.startswith("api/v1/uploads/"):
        return f"/{file_path}"
    if file_path.startswith("/uploads/"):
        return f"/api/v1{file_path}"
    if file_path.startswith("uploads/"):
        return f"/api/v1/{file_path}"
    if file_path.startswith("teachers/"):
        return f"/api/v1/uploads/{file_path}"
    return f"/api/v1/uploads/teachers/{file_path}"


def resolve_local_photo_path(file_path: str) -> Optional[str]:
    """Поиск физического файла на диске в возможных директориях uploads."""
    if not file_path:
        return None
    basename = os.path.basename(file_path)
    candidates = [
        os.path.join(TEACHERS_UPLOADS_DIR, basename),
        os.path.join(UPLOAD_DIR, "teachers", basename),
        os.path.join(UPLOAD_DIR, "photos", basename),
        os.path.join(UPLOAD_DIR, file_path.lstrip("/")),
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


@router.get("/{teacher_id}/photos", response_model=List[TeacherPhotoItem], summary="Список всех фотографий преподавателя")
async def get_teacher_photos(
    teacher_id: int,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Возвращает список всех фотографий преподавателя с отметкой об основной."""
    rows = await conn.fetch(
        """
        SELECT id, file_path, is_primary, created_at
        FROM public.teacher_photos
        WHERE teacher_id = $1
        ORDER BY is_primary DESC, created_at DESC;
        """,
        teacher_id,
    )

    items = []
    for r in rows:
        created_str = r["created_at"].isoformat() if r["created_at"] else ""
        items.append({
            "id": r["id"],
            "url": f"/api/v1/teachers/photos/{r['id']}/image",
            "is_primary": bool(r["is_primary"]),
            "created_at": created_str,
        })
    return items


@router.get("/photos/{photo_id}/image", summary="Получить изображение фотографии (с диска или из PostgreSQL)")
async def get_teacher_photo_image(
    photo_id: int,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    row = await conn.fetchrow(
        "SELECT file_path, photo_data, COALESCE(content_type, 'image/jpeg') AS content_type FROM public.teacher_photos WHERE id = $1;",
        photo_id,
    )
    if not row:
        raise HTTPException(status_code=404, detail="Фотография не найдена")

    no_cache = {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
    }
    disk_path = resolve_local_photo_path(row["file_path"] or "")
    if disk_path and os.path.exists(disk_path):
        with open(disk_path, "rb") as f:
            return Response(content=f.read(), media_type=row["content_type"], headers=no_cache)

    if row["photo_data"]:
        raw_bytes = bytes(row["photo_data"])
        try:
            os.makedirs(TEACHERS_UPLOADS_DIR, exist_ok=True)
            restore_name = os.path.basename(row["file_path"] or f"photo_{photo_id}.jpg")
            with open(os.path.join(TEACHERS_UPLOADS_DIR, restore_name), "wb") as rf:
                rf.write(raw_bytes)
        except Exception:
            pass
        return Response(content=raw_bytes, media_type=row["content_type"], headers=no_cache)

    raise HTTPException(status_code=404, detail="Файл фотографии отсутствует на диске и в БД")


@router.post("/{teacher_id}/photos", response_model=TeacherPhotoItem, status_code=status.HTTP_201_CREATED, summary="Загрузить фотографию преподавателя")
async def upload_teacher_photo(
    teacher_id: int,
    request: Request,
    file: UploadFile = File(...),
    force_confirm: bool = Query(False, description="Подтвердить загрузку при предупреждении о похожем лице"),
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Загрузка нового снимка преподавателя:
    1. Сохраняет оригинальные сырые байты файла напрямую на диск без искажений.
    2. Прогоняет через детектор InsightFace SCRFD и экстрактор ArcFace.
    3. При отсутствии лица удаляет файл и возвращает ошибку 400.
    4. Записывает 512-мерный вектор в public.teacher_photos.
    5. Если это первая фотография, выставляет is_primary = TRUE.
    6. Обновляет кэш биометрии в памяти без перезапуска сервера.
    """
    # Проверка существования преподавателя
    teacher_exists = await conn.fetchval(
        "SELECT mid FROM public.people WHERE mid = $1", teacher_id
    )
    if not teacher_exists:
        raise HTTPException(status_code=404, detail=f"Преподаватель #{teacher_id} не найден в базе данных")

    file_ext = os.path.splitext(file.filename or "")[1].lower() or ".jpg"
    if file_ext not in [".jpg", ".jpeg", ".png"]:
        file_ext = ".jpg"

    unique_filename = f"{teacher_id}_{int(time.time())}_{uuid.uuid4().hex[:6]}{file_ext}"
    dest_path = os.path.join(TEACHERS_UPLOADS_DIR, unique_filename)

    # 1. Сохранение сырых оригинальных байтов файла напрямую на диск
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Файл пуст")

    with open(dest_path, "wb") as f:
        f.write(content)

    # 2. Декодирование для работы детектора InsightFace
    nparr = np.frombuffer(content, np.uint8)
    image_np = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if image_np is None or image_np.size == 0:
        if os.path.exists(dest_path):
            os.remove(dest_path)
        raise HTTPException(status_code=400, detail="Не удалось декодировать изображение. Поддерживаются форматы JPEG и PNG.")

    # 3. Контроль качества кадра (освещённость, размер лица, углы yaw/pitch/roll) и проверка на двойника
    try:
        emb_bytes, bbox, quality_meta = await validate_teacher_photo_candidate(
            conn,
            camera_service,
            image_np,
            teacher_id,
            force_confirm=force_confirm,
        )
    except HTTPException:
        if os.path.exists(dest_path):
            os.remove(dest_path)
        raise

    # Проверка наличия уже существующих фото для определения primary
    existing_count = await conn.fetchval(
        "SELECT COUNT(*) FROM public.teacher_photos WHERE teacher_id = $1", teacher_id
    )
    is_primary = (existing_count == 0)

    # Сохранение записи в teacher_photos (включая бинарный JPEG в PostgreSQL для переноса между серверами)
    web_url = f"/api/v1/uploads/teachers/{unique_filename}"
    content_type = file.content_type or ("image/png" if file_ext == ".png" else "image/jpeg")
    row = await conn.fetchrow(
        """
        INSERT INTO public.teacher_photos (teacher_id, file_path, embedding, is_primary, photo_data, content_type, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        RETURNING id, created_at;
        """,
        teacher_id,
        web_url,
        emb_bytes,
        is_primary,
        content,
        content_type,
    )

    photo_id = row["id"]
    created_at_str = row["created_at"].isoformat() if row["created_at"] else ""

    # Синхронизация с teacher_biometrics для обратной совместимости
    if is_primary:
        await conn.execute(
            """
            INSERT INTO public.teacher_biometrics (teacher_id, photo_path, embedding, photo_data, updated_at)
            VALUES ($1, $2, $3, $4, NOW())
            ON CONFLICT (teacher_id) DO UPDATE SET
                photo_path = EXCLUDED.photo_path,
                embedding = EXCLUDED.embedding,
                photo_data = EXCLUDED.photo_data,
                updated_at = NOW();
            """,
            teacher_id,
            unique_filename,
            emb_bytes,
            content,
        )

    # Обновление рабочего кэша биометрии в памяти камеры без перезапуска сервера
    active_pool = getattr(request.app.state, "db_pool", None) or db_module.pool
    if active_pool:
        await camera_service.load_biometrics_from_db(active_pool)
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="TEACHER_PHOTO_UPLOAD",
        entity_type="teacher_photos",
        entity_id=photo_id,
        details={"teacher_id": teacher_id, "is_primary": is_primary, "quality": quality_meta.get("quality")},
    )

    return {
        "id": photo_id,
        "url": f"/api/v1/teachers/photos/{photo_id}/image",
        "is_primary": is_primary,
        "created_at": created_at_str,
    }


@router.post("/{teacher_id}/snapshot", response_model=TeacherPhotoItem, status_code=status.HTTP_201_CREATED, summary="Сделать снимок с камеры киоска и добавить в галерею")
@router.post("/{teacher_id}/photos/capture", response_model=TeacherPhotoItem, status_code=status.HTTP_201_CREATED, summary="Сделать снимок с камеры киоска и добавить в галерею (алиас)")
async def capture_snapshot_for_teacher(
    teacher_id: int,
    request: Request,
    force_confirm: bool = Query(False, description="Подтвердить сохранение при предупреждении о похожем лице"),
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Захватывает текущий кадр с камеры терминала, вычисляет ArcFace вектор и сохраняет фото."""
    teacher_exists = await conn.fetchval(
        "SELECT mid FROM public.people WHERE mid = $1", teacher_id
    )
    if not teacher_exists:
        raise HTTPException(status_code=404, detail=f"Преподаватель #{teacher_id} не найден в базе данных")

    raw = camera_service.get_raw_snapshot()
    if raw is None or not isinstance(raw, np.ndarray) or raw.size == 0:
        raise HTTPException(status_code=503, detail="Камера отключена или не захватила кадр")

    if raw.dtype != np.uint8:
        raw = raw.astype(np.uint8)
    if len(raw.shape) == 2:
        raw = cv2.cvtColor(raw, cv2.COLOR_GRAY2BGR)

    emb_bytes, bbox, quality_meta = await validate_teacher_photo_candidate(
        conn,
        camera_service,
        raw,
        teacher_id,
        force_confirm=force_confirm,
    )

    unique_filename = f"{teacher_id}_{int(time.time())}_{uuid.uuid4().hex[:6]}.jpg"
    dest_path = os.path.join(TEACHERS_UPLOADS_DIR, unique_filename)

    cv2.imwrite(dest_path, raw, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
    ok_enc, enc_buf = cv2.imencode(".jpg", raw, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
    snap_bytes = enc_buf.tobytes() if ok_enc else None

    existing_count = await conn.fetchval(
        "SELECT COUNT(*) FROM public.teacher_photos WHERE teacher_id = $1", teacher_id
    )
    is_primary = (existing_count == 0)

    web_url = f"/api/v1/uploads/teachers/{unique_filename}"
    row = await conn.fetchrow(
        """
        INSERT INTO public.teacher_photos (teacher_id, file_path, embedding, is_primary, photo_data, content_type, created_at)
        VALUES ($1, $2, $3, $4, $5, 'image/jpeg', NOW())
        RETURNING id, created_at;
        """,
        teacher_id,
        web_url,
        emb_bytes,
        is_primary,
        snap_bytes,
    )

    photo_id = row["id"]
    created_at_str = row["created_at"].isoformat() if row["created_at"] else ""

    if is_primary:
        await conn.execute(
            """
            INSERT INTO public.teacher_biometrics (teacher_id, photo_path, embedding, photo_data, updated_at)
            VALUES ($1, $2, $3, $4, NOW())
            ON CONFLICT (teacher_id) DO UPDATE SET
                photo_path = EXCLUDED.photo_path,
                embedding = EXCLUDED.embedding,
                photo_data = EXCLUDED.photo_data,
                updated_at = NOW();
            """,
            teacher_id,
            unique_filename,
            emb_bytes,
            snap_bytes,
        )

    active_pool = getattr(request.app.state, "db_pool", None) or db_module.pool
    if active_pool:
        await camera_service.load_biometrics_from_db(active_pool)
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="TEACHER_PHOTO_SNAPSHOT",
        entity_type="teacher_photos",
        entity_id=photo_id,
        details={"teacher_id": teacher_id, "is_primary": is_primary, "quality": quality_meta.get("quality")},
    )

    return {
        "id": photo_id,
        "url": f"/api/v1/teachers/photos/{photo_id}/image",
        "is_primary": is_primary,
        "created_at": created_at_str,
    }


@router.put("/photos/{photo_id}/set-primary", response_model=PhotoActionResponse, summary="Назначить фотографию основной")
async def set_primary_photo(
    photo_id: int,
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Назначает выбранную фотографию основной:
    1. Сбрасывает is_primary = FALSE у всех остальных фото преподавателя.
    2. Выставляет is_primary = TRUE у выбранной фотографии.
    3. Синхронизирует профиль с teacher_biometrics.
    4. Обновляет кэш распознавания в сервисе камеры.
    """
    row = await conn.fetchrow(
        "SELECT id, teacher_id, file_path, embedding, photo_data FROM public.teacher_photos WHERE id = $1", photo_id
    )
    if not row:
        raise HTTPException(status_code=404, detail="Фотография не найдена")

    teacher_id = row["teacher_id"]
    file_path = row["file_path"]
    emb_bytes = row["embedding"]
    p_data = row["photo_data"]

    async with conn.transaction():
        await conn.execute(
            "UPDATE public.teacher_photos SET is_primary = FALSE WHERE teacher_id = $1", teacher_id
        )
        await conn.execute(
            "UPDATE public.teacher_photos SET is_primary = TRUE WHERE id = $1", photo_id
        )
        filename = os.path.basename(file_path)
        await conn.execute(
            """
            INSERT INTO public.teacher_biometrics (teacher_id, photo_path, embedding, photo_data, updated_at)
            VALUES ($1, $2, $3, $4, NOW())
            ON CONFLICT (teacher_id) DO UPDATE SET
                photo_path = EXCLUDED.photo_path,
                embedding = EXCLUDED.embedding,
                photo_data = COALESCE(EXCLUDED.photo_data, public.teacher_biometrics.photo_data),
                updated_at = NOW();
            """,
            teacher_id,
            filename,
            emb_bytes,
            p_data,
        )

    active_pool = getattr(request.app.state, "db_pool", None) or db_module.pool
    if active_pool:
        await camera_service.load_biometrics_from_db(active_pool)
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="TEACHER_PHOTO_SET_PRIMARY",
        entity_type="teacher_photos",
        entity_id=photo_id,
        details={"teacher_id": teacher_id},
    )

    return PhotoActionResponse(success=True, message="Основная фотография успешно обновлена")


@router.delete("/photos/{photo_id}", response_model=PhotoActionResponse, summary="Удалить фотографию преподавателя")
async def delete_teacher_photo(
    photo_id: int,
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Удаляет фотографию с диска и из базы данных:
    1. Удаляет файл из директории uploads/teachers/.
    2. Удаляет запись из public.teacher_photos.
    3. Если удаляемое фото было основным, автоматически назначает основным любое оставшееся фото.
    4. Если фото не осталось, удаляет профиль из teacher_biometrics.
    5. Обновляет кэш распознавания в сервисе камеры.
    """
    row = await conn.fetchrow(
        "SELECT id, teacher_id, file_path, is_primary FROM public.teacher_photos WHERE id = $1", photo_id
    )
    if not row:
        raise HTTPException(status_code=404, detail="Фотография не найдена")

    teacher_id = row["teacher_id"]
    file_path = row["file_path"]
    was_primary = bool(row["is_primary"])

    # Физическое удаление файла с диска
    disk_path = resolve_local_photo_path(file_path)
    if disk_path and os.path.exists(disk_path):
        try:
            os.remove(disk_path)
        except Exception:
            pass

    async with conn.transaction():
        await conn.execute("DELETE FROM public.teacher_photos WHERE id = $1", photo_id)

        if was_primary:
            # Назначаем основным любое оставшееся фото
            next_row = await conn.fetchrow(
                """
                SELECT id, file_path, embedding
                FROM public.teacher_photos
                WHERE teacher_id = $1
                ORDER BY created_at DESC
                LIMIT 1;
                """,
                teacher_id,
            )
            if next_row:
                await conn.execute(
                    "UPDATE public.teacher_photos SET is_primary = TRUE WHERE id = $1", next_row["id"]
                )
                filename = os.path.basename(next_row["file_path"])
                await conn.execute(
                    """
                    INSERT INTO public.teacher_biometrics (teacher_id, photo_path, embedding, updated_at)
                    VALUES ($1, $2, $3, NOW())
                    ON CONFLICT (teacher_id) DO UPDATE SET
                        photo_path = EXCLUDED.photo_path,
                        embedding = EXCLUDED.embedding,
                        updated_at = NOW();
                    """,
                    teacher_id,
                    filename,
                    next_row["embedding"],
                )
            else:
                # Фотографий больше нет
                await conn.execute("DELETE FROM public.teacher_biometrics WHERE teacher_id = $1", teacher_id)

    active_pool = getattr(request.app.state, "db_pool", None) or db_module.pool
    if active_pool:
        await camera_service.load_biometrics_from_db(active_pool)
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="TEACHER_PHOTO_DELETE",
        entity_type="teacher_photos",
        entity_id=photo_id,
        details={"teacher_id": teacher_id, "was_primary": was_primary},
    )

    return PhotoActionResponse(success=True, message="Фотография успешно удалена")
