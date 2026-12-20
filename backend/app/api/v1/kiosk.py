# -*- coding: utf-8 -*-
import os
import io
import time
import base64
import asyncio
import logging
import cv2
import numpy as np
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status, UploadFile, File, Form, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse, FileResponse, Response
import asyncpg

from ...core.database import get_db_connection, pool
from ...core.security import ARGUS_SESSION_COOKIE, AuthenticatedUser, extract_argus_token, require_permission, get_optional_user
from ...schemas.kiosk import (
    KioskSettingsSchema,
    TeacherBiometricStatusItem,
    BiometricsUploadResponse,
    KioskStatsSummary,
    TeacherWeeklyScheduleResponse,
    CarouselScheduleResponse,
    CameraSnapshotResponse,
)
from ...repositories.kiosk import KioskRepository
from ...services.audit_service import log_audit_event
from ...services.camera import camera_service as face_recognition_service, PHOTOS_DIR
from ...services.face_quality import validate_teacher_photo_candidate
from ...services.pg_event_bus import CHANNEL_BIOMETRICS_SYNC, publish_pg_notify
from ...services.display_settings import display_settings
from ...services.settings_service import settings_service
from ...services.live_access import watch
from .live_access import active_account, run_protected_socket, same_origin, stream_authorizer

logger = logging.getLogger("argus.kiosk")

from . import kiosk_devices

router = APIRouter()
router.include_router(kiosk_devices.router)


async def frame_generator(request: Request, authorize=None):
    """Асинхронный генератор MJPEG с кэшированием сжатия и мгновенным завершением при отключении клиента."""
    last_sent_key = None
    face_recognition_service.subscribers += 1
    try:
        while True:
            if await request.is_disconnected() or (authorize and not await authorize()):
                break

            frame_bytes, cur_key, is_live = await asyncio.to_thread(
                face_recognition_service.get_jpeg_frame_with_meta
            )
            if frame_bytes and cur_key != last_sent_key:
                last_sent_key = cur_key
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
                )
            await asyncio.sleep(0.035 if is_live else 0.5)
    except asyncio.CancelledError:
        return
    finally:
        face_recognition_service.subscribers -= 1


@router.get("/video_feed", summary="MJPEG видеопоток с камеры")
async def video_feed(request: Request):
    return await protected_video_feed(request)


@router.get("/admin/video-feed", include_in_schema=False)
async def protected_video_feed(request: Request):
    token = extract_argus_token(request)
    account = await active_account(token)
    if not account or not account["permissions"].get("tab_camera"):
        raise HTTPException(403, "Доступ к камере отозван")

    async def stream():
        with watch(account["username"], account["session_id"]) as signal:
            authorize = stream_authorizer(token, account["username"], "tab_camera", signal)
            async for frame in frame_generator(request, authorize):
                yield frame

    return StreamingResponse(stream(), media_type="multipart/x-mixed-replace; boundary=frame",
                             headers={"Cache-Control": "no-store"})


@router.get("/video-feed", include_in_schema=False)
async def get_video_feed_alias(request: Request):
    return await video_feed(request)


@router.post("/camera/snapshot", response_model=CameraSnapshotResponse, summary="Захват текущего кадра с камеры")
async def take_camera_snapshot(
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
):
    """Захватывает чистый кадр (raw_frame) с камеры без рамок в формате Base64 JPEG."""
    jpeg_bytes = face_recognition_service.get_raw_snapshot_jpeg()
    if not jpeg_bytes:
        return CameraSnapshotResponse(
            success=False,
            message="Камера недоступна или не сформировала кадр",
        )
    b64_str = base64.b64encode(jpeg_bytes).decode("utf-8")
    return CameraSnapshotResponse(
        success=True,
        image_base64=f"data:image/jpeg;base64,{b64_str}",
        message="Снимок успешно захвачен",
    )


@router.post("/camera/snapshot/{teacher_id}", response_model=BiometricsUploadResponse, summary="Сделать снимок с камеры и привязать к преподавателю")
async def take_snapshot_for_teacher(
    teacher_id: int,
    request: Request,
    force_confirm: bool = Query(False, description="Подтвердить сохранение при предупреждении о похожем лице"),
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Захватывает чистый кадр с камеры, проверяет качество, вычисляет 512-D вектор ArcFace и сохраняет профиль преподавателя."""
    repo = KioskRepository(conn)
    t_name = await conn.fetchval(
        "SELECT TRIM(CONCAT_WS(' ', lastname, firstname, patronymic)) FROM public.people WHERE mid = $1;",
        teacher_id,
    ) or f"Преподаватель #{teacher_id}"

    raw_frame = face_recognition_service.get_raw_snapshot()
    if raw_frame is None or raw_frame.size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Камера отключена или не сформировала кадр",
        )

    emb_bytes, _bbox, quality_meta = await validate_teacher_photo_candidate(
        conn,
        face_recognition_service,
        raw_frame,
        teacher_id,
        force_confirm=force_confirm,
    )

    safe_name = t_name.replace("/", "_").replace("\\", "_")
    photo_fn = f"{teacher_id}__{safe_name}.jpg"
    photo_path = os.path.join(face_recognition_service.path_images, photo_fn)
    cv2.imwrite(photo_path, raw_frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
    legacy_path = os.path.join(PHOTOS_DIR, f"teacher_{teacher_id}.jpg")
    cv2.imwrite(legacy_path, raw_frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
    face_recognition_service.add_single_face(photo_path, teacher_id, t_name)
    ok_enc, enc_buf = cv2.imencode(".jpg", raw_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
    raw_jpeg_bytes = enc_buf.tobytes() if ok_enc else None

    await repo.save_biometrics(teacher_id, photo_fn, emb_bytes, photo_data=raw_jpeg_bytes)
    await conn.execute(
        """
        INSERT INTO public.teacher_photos (teacher_id, file_path, embedding, is_primary, photo_data, content_type, created_at)
        VALUES ($1, $2, $3, TRUE, $4, 'image/jpeg', NOW());
        """,
        teacher_id,
        f"/api/v1/uploads/teachers/{photo_fn}",
        emb_bytes,
        raw_jpeg_bytes,
    )
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="BIOMETRICS_SNAPSHOT",
        entity_type="teacher_biometrics",
        entity_id=teacher_id,
        details={"photo": photo_fn, "quality": quality_meta.get("quality")},
    )
    return BiometricsUploadResponse(
        success=True,
        message=f"Снимок с камеры успешно привязан к преподавателю #{teacher_id}",
        teacher_id=teacher_id,
        photo_url=f"/api/v1/kiosk/photos/{teacher_id}",
        embedding_size=512,
    )


@router.post("/biometrics/upload/{teacher_id}", response_model=BiometricsUploadResponse, summary="Загрузить фото преподавателя из файла")
async def upload_teacher_biometrics_file(
    teacher_id: int,
    request: Request,
    file: UploadFile = File(...),
    force_confirm: bool = Query(False, description="Подтвердить сохранение при предупреждении о двойнике"),
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Алиас для загрузки фотографии с диска."""
    return await upload_teacher_biometrics(
        teacher_id=teacher_id,
        request=request,
        file=file,
        use_camera_snapshot=False,
        force_confirm=force_confirm,
        actor=actor,
        conn=conn,
    )


@router.post("/biometrics/{teacher_id}", response_model=BiometricsUploadResponse, summary="Сохранить фото и рассчитать биометрию")
async def upload_teacher_biometrics(
    teacher_id: int,
    request: Request,
    file: Optional[UploadFile] = File(None),
    use_camera_snapshot: bool = Form(False),
    force_confirm: bool = Form(False),
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Привязка биометрического профиля к преподавателю:
    - Загрузка изображения из файла (JPEG/PNG)
    - Либо моментальный снимок с камеры терминала
    - Расчет 512-мерного эмбеддинга ArcFace и сохранение в teacher_biometrics.
    """
    img_bgr = None

    if use_camera_snapshot:
        raw_frame = face_recognition_service.get_raw_snapshot()
        if raw_frame is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Не удалось получить снимок с камеры (камера отключена)",
            )
        img_bgr = raw_frame
    elif file is not None:
        file_bytes = await file.read()
        nparr = np.frombuffer(file_bytes, np.uint8)
        img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img_bgr is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Не удалось декодировать файл изображения",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Необходимо прикрепить файл или включить флаг снимка с камеры",
        )

    # Контроль качества фото и проверка на двойника + 512-D эмбеддинг ArcFace
    emb_bytes, bbox, quality_meta = await validate_teacher_photo_candidate(
        conn,
        face_recognition_service,
        img_bgr,
        teacher_id,
        force_confirm=force_confirm,
    )

    # 1. Получаем ФИО преподавателя
    repo = KioskRepository(conn)
    t_name = await conn.fetchval(
        "SELECT TRIM(CONCAT_WS(' ', lastname, firstname, patronymic)) FROM public.people WHERE mid = $1;",
        teacher_id,
    ) or f"Преподаватель #{teacher_id}"

    # 2. Сохраняем фото на диск по шаблону VisionAttend: backend/uploads/teachers/{teacher_id}__{full_name}.jpg
    safe_name = t_name.replace("/", "_").replace("\\", "_")
    photo_filename = f"{teacher_id}__{safe_name}.jpg"
    photo_path = os.path.join(face_recognition_service.path_images, photo_filename)
    cv2.imwrite(photo_path, img_bgr, [cv2.IMWRITE_JPEG_QUALITY, 95])

    # Дубликат для обратной совместимости в PHOTOS_DIR
    legacy_path = os.path.join(PHOTOS_DIR, f"teacher_{teacher_id}.jpg")
    cv2.imwrite(legacy_path, img_bgr, [cv2.IMWRITE_JPEG_QUALITY, 95])

    # 3. Мгновенно добавляем в память и сохраняем дисковый кэш face_cache_insightface.pkl (0.1 сек)
    face_recognition_service.add_single_face(photo_path, teacher_id, t_name)

    ok_enc, enc_buf = cv2.imencode(".jpg", img_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
    raw_jpeg_bytes = enc_buf.tobytes() if ok_enc else None

    # 4. Сохраняем в PostgreSQL (для синхронизации и статуса has_photo: true)
    await repo.save_biometrics(teacher_id, photo_filename, emb_bytes, photo_data=raw_jpeg_bytes)
    existing_cnt = await conn.fetchval("SELECT COUNT(*) FROM public.teacher_photos WHERE teacher_id = $1;", teacher_id)
    if existing_cnt == 0:
        await conn.execute(
            """
            INSERT INTO public.teacher_photos (teacher_id, file_path, embedding, is_primary, photo_data, content_type, created_at)
            VALUES ($1, $2, $3, TRUE, $4, 'image/jpeg', NOW());
            """,
            teacher_id,
            f"/api/v1/uploads/teachers/{photo_filename}",
            emb_bytes,
            raw_jpeg_bytes,
        )
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="BIOMETRICS_UPLOAD",
        entity_type="teacher_biometrics",
        entity_id=teacher_id,
        details={"use_camera_snapshot": use_camera_snapshot, "photo": photo_filename, "quality": quality_meta.get("quality")},
    )

    return BiometricsUploadResponse(
        success=True,
        message=f"Биометрический профиль преподавателя #{teacher_id} успешно сохранен",
        teacher_id=teacher_id,
        photo_url=f"/api/v1/kiosk/photos/{teacher_id}",
        embedding_size=512,
    )


@router.delete("/biometrics/{teacher_id}", summary="Удалить биометрию преподавателя")
async def delete_teacher_biometrics(
    teacher_id: int,
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Удаляет фото и вектор биометрии преподавателя с диска, из базы и из памяти."""
    repo = KioskRepository(conn)

    # 1. Физическое удаление файлов с диска и из кэша face_cache_insightface.pkl
    face_recognition_service.remove_face(teacher_id)

    # 2. Удаление из базы данных
    success = await repo.delete_biometrics(teacher_id)
    await publish_pg_notify(conn, CHANNEL_BIOMETRICS_SYNC, {"event": "BIOMETRICS_UPDATED", "teacher_id": teacher_id})
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="BIOMETRICS_DELETE",
        entity_type="teacher_biometrics",
        entity_id=teacher_id,
        details={"deleted": success},
    )

    return {"status": "ok", "message": f"Биометрия преподавателя #{teacher_id} полностью удалена", "deleted": success}


@router.get("/biometrics/status", response_model=List[TeacherBiometricStatusItem], summary="Статус биометрии всех преподавателей")
async def get_teachers_biometrics_status(
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Возвращает список преподавателей с отметкой о наличии фото и эмбеддинга."""
    repo = KioskRepository(conn)
    return await repo.get_teacher_biometrics_status()


@router.get("/teachers-biometrics", response_model=List[TeacherBiometricStatusItem], summary="Список преподавателей с биометрией и визитами", include_in_schema=False)
async def get_teachers_biometrics_alias(
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await get_teachers_biometrics_status(actor=actor, conn=conn)


@router.get("/photos/{teacher_id}", summary="Получить фото преподавателя")
async def get_teacher_photo(
    teacher_id: int,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Отдает сохраненную фотографию преподавателя либо SVG заглушку с отключением HTTP-кэширования."""
    no_cache_headers = {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
    }

    # 1. Поиск в backend/uploads/teachers/ по шаблону {teacher_id}__*.jpg
    if os.path.exists(face_recognition_service.path_images):
        prefix = f"{teacher_id}__"
        for fn in os.listdir(face_recognition_service.path_images):
            if fn.startswith(prefix) or fn == f"{teacher_id}.jpg" or fn == f"{teacher_id}.png":
                fpath = os.path.join(face_recognition_service.path_images, fn)
                if os.path.exists(fpath):
                    return FileResponse(fpath, media_type="image/jpeg", headers=no_cache_headers)

    # 2. Поиск по имени из БД или в legacy каталоге
    repo = KioskRepository(conn)
    photo_filename = await repo.get_biometric_photo_path(teacher_id)
    if photo_filename:
        for b_dir in [face_recognition_service.path_images, PHOTOS_DIR]:
            photo_full_path = os.path.join(b_dir, photo_filename)
            if os.path.exists(photo_full_path):
                return FileResponse(photo_full_path, media_type="image/jpeg", headers=no_cache_headers)

    legacy_photo = os.path.join(PHOTOS_DIR, f"teacher_{teacher_id}.jpg")
    if os.path.exists(legacy_photo):
        return FileResponse(legacy_photo, media_type="image/jpeg", headers=no_cache_headers)

    # 3. Восстановление/отдача напрямую из PostgreSQL (photo_data BYTEA) при переносе образа на другой сервер
    db_photo = await conn.fetchrow(
        """
        SELECT file_path, photo_data, COALESCE(content_type, 'image/jpeg') AS content_type
        FROM public.teacher_photos
        WHERE teacher_id = $1 AND photo_data IS NOT NULL
        ORDER BY is_primary DESC, created_at DESC
        LIMIT 1;
        """,
        teacher_id,
    )
    if db_photo and db_photo["photo_data"]:
        raw_bytes = bytes(db_photo["photo_data"])
        try:
            os.makedirs(face_recognition_service.path_images, exist_ok=True)
            restore_name = os.path.basename(db_photo["file_path"] or f"{teacher_id}__.jpg")
            with open(os.path.join(face_recognition_service.path_images, restore_name), "wb") as rf:
                rf.write(raw_bytes)
        except Exception:
            pass
        return Response(content=raw_bytes, media_type=db_photo["content_type"], headers=no_cache_headers)

    tb_photo = await conn.fetchrow(
        "SELECT photo_path, photo_data FROM public.teacher_biometrics WHERE teacher_id = $1 AND photo_data IS NOT NULL;",
        teacher_id,
    )
    if tb_photo and tb_photo["photo_data"]:
        return Response(content=bytes(tb_photo["photo_data"]), media_type="image/jpeg", headers=no_cache_headers)

    # SVG заглушка
    svg_data = """<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
    </svg>"""
    return Response(content=svg_data, media_type="image/svg+xml", headers=no_cache_headers)


@router.get("/settings")
async def public_settings(response: Response, conn: asyncpg.Connection = Depends(get_db_connection)):
    response.headers["Cache-Control"] = "no-store"
    return display_settings(await settings_service.get_config(conn=conn))


@router.get("/media-access")
async def media_access(request: Request, response: Response,
                       user: Optional[AuthenticatedUser] = Depends(get_optional_user),
                       conn=Depends(get_db_connection)):
    response.headers["Cache-Control"] = "no-store"
    device = await kiosk_devices.lookup(request, conn, touch=True)
    if device:
        return {"device": device["name"], "video": device["video"], "photos": device["photos"]}
    camera = bool(user and user.has_permission("tab_camera"))
    return {"video": camera, "photos": camera or bool(user and user.has_permission("can_manage_kiosk"))}


@router.get("/admin/settings", response_model=KioskSettingsSchema, summary="Получить настройки терминала")
async def get_kiosk_settings(
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Текущие настройки камеры, порога распознавания и таймеров."""
    return await settings_service.get_config(conn=conn)


@router.put("/settings", response_model=KioskSettingsSchema, summary="Обновить настройки терминала")
async def update_kiosk_settings(
    payload: KioskSettingsSchema,
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Обновление параметров камеры и табло с авто-перезапуском видеопотока при необходимости."""
    res = await settings_service.update_config(payload.model_dump(exclude_unset=True), conn=conn)
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="KIOSK_SETTINGS_UPDATE",
        entity_type="kiosk_settings",
        entity_id="settings",
    )
    return res


@router.get("/stats", response_model=KioskStatsSummary, summary="Сводная статистика работы табло")
async def get_kiosk_stats(
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_camera")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Счетчики подходов за сегодня, неделю, топ преподавателей и журнал фиксаций."""
    repo = KioskRepository(conn)
    return await repo.get_stats()


@router.get("/teacher-schedule/{teacher_id}", response_model=TeacherWeeklyScheduleResponse, summary="Недельное расписание преподавателя")
async def get_teacher_kiosk_schedule(
    teacher_id: int,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Персональное расписание на текущую неделю для отображения на табло при подходе преподавателя."""
    repo = KioskRepository(conn)
    return await repo.get_teacher_weekly_schedule(teacher_id)


@router.get("/personal-schedule/{teacher_id}", response_model=TeacherWeeklyScheduleResponse, summary="Персональное расписание преподавателя", include_in_schema=False)
async def get_personal_schedule_alias(
    teacher_id: int,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await get_teacher_kiosk_schedule(teacher_id=teacher_id, conn=conn)


@router.get("/carousel-schedule", response_model=CarouselScheduleResponse, summary="Расписание для карусели инфотабло")
async def get_carousel_kiosk_schedule(
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """Агрегированное расписание кафедры для циклического показа в режиме ожидания."""
    repo = KioskRepository(conn)
    return await repo.get_carousel_schedule()


@router.websocket("/ws")
async def kiosk_websocket_endpoint(websocket: WebSocket):
    await _camera_socket(websocket)


async def _camera_socket(websocket: WebSocket):
    """
    WebSocket канал для информационного табло.
    Сервер мгновенно отправляет события при распознавании преподавателя:
    { "event": "TEACHER_DETECTED", "teacher_id": 38, "teacher_name": "Иванов И.И." }
    или при потере лица:
    { "event": "TIMEOUT_EXPIRED" }
    """
    if not same_origin(websocket):
        await websocket.close(code=1008)
        return
    await face_recognition_service.ws_manager.connect(websocket)
    try:
        await websocket.send_json({
            "event": "CONNECTED",
            "message": "Камера и видеоаналитика активны",
        })
        while True:
            # Поддерживаем соединение и принимаем пинги / команды от фронтенда
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.warning(f"[Kiosk WS] Ошибка соединения WebSocket: {e}")
    finally:
        face_recognition_service.ws_manager.disconnect(websocket)


@router.websocket("/admin/ws")
async def protected_camera_socket(websocket: WebSocket):
    if not same_origin(websocket):
        await websocket.close(code=1008)
        return
    async def authorized(socket):
        socket.state.camera_authorized = True
        await _camera_socket(socket)

    await run_protected_socket(websocket, websocket.cookies.get(ARGUS_SESSION_COOKIE),
                               "tab_camera", authorized)


@router.get("/devices/video")
async def device_video(request: Request):
    if not await kiosk_devices.valid(request, video=True):
        raise HTTPException(403)
    until = 0

    async def authorize():
        nonlocal until
        now = time.monotonic()
        if now >= until:
            if not await kiosk_devices.valid(request, video=True):
                return False
            until = now + 4
        return True

    return StreamingResponse(frame_generator(request, authorize),
                             media_type="multipart/x-mixed-replace; boundary=frame",
                             headers={"Cache-Control": "no-store"})


@router.websocket("/devices/ws")
async def device_socket(websocket: WebSocket):
    if not same_origin(websocket) or not await kiosk_devices.valid(websocket):
        await websocket.close(code=1008)
        return
    websocket.state.display_device = True
    task = asyncio.create_task(_camera_socket(websocket))
    try:
        while not task.done():
            done, _ = await asyncio.wait([task], timeout=4)
            if done:
                await task
                return
            if not await kiosk_devices.valid(websocket):
                await websocket.close(code=1008)
                return
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
