# backend/app/services/face_quality.py
# -*- coding: utf-8 -*-
import math
from typing import Any, Dict, List, Optional, Tuple

import asyncpg
import cv2
import numpy as np
from fastapi import HTTPException, status

MIN_FACE_SIZE_PX = 64
MIN_BRIGHTNESS = 35.0
MAX_BRIGHTNESS = 235.0
MIN_CONTRAST_STD = 14.0
MAX_YAW_DEG = 32.0
MAX_PITCH_DEG = 28.0
MAX_ROLL_DEG = 25.0
DUPLICATE_SIMILARITY_THRESHOLD = 0.52


def estimate_head_pose_from_5pts(
    kps: Optional[np.ndarray],
    bbox: Tuple[int, int, int, int],
) -> Tuple[float, float, float]:
    """
    Оценка углов поворота головы (yaw, pitch, roll в градусах)
    по 5 ключевым точкам SCRFD (левый глаз, правый глаз, нос, левый и правый углы рта).
    """
    if kps is None:
        return 0.0, 0.0, 0.0
    pts = np.asarray(kps, dtype=np.float32)
    if pts.shape != (5, 2):
        return 0.0, 0.0, 0.0

    left_eye, right_eye, nose, mouth_left, mouth_right = pts
    # 1. Roll: наклон линии глаз
    dx_eye = float(right_eye[0] - left_eye[0])
    dy_eye = float(right_eye[1] - left_eye[1])
    eye_dist = max(1.0, math.hypot(dx_eye, dy_eye))
    roll_deg = math.degrees(math.atan2(dy_eye, dx_eye))

    # 2. Yaw: смещение кончика носа относительно середины линии глаз (в системе координат лица)
    eye_mid = (left_eye + right_eye) * 0.5
    mouth_mid = (mouth_left + mouth_right) * 0.5
    cos_r = math.cos(math.radians(-roll_deg))
    sin_r = math.sin(math.radians(-roll_deg))

    def _rot(p: np.ndarray) -> Tuple[float, float]:
        rx = (p[0] - eye_mid[0]) * cos_r - (p[1] - eye_mid[1]) * sin_r
        ry = (p[0] - eye_mid[0]) * sin_r + (p[1] - eye_mid[1]) * cos_r
        return float(rx), float(ry)

    nose_x, nose_y = _rot(nose)
    _, mouth_y = _rot(mouth_mid)

    # Нормализованное горизонтальное смещение носа (~0 при анфасе, +-0.5 при ~35-45 град)
    yaw_ratio = max(-1.0, min(1.0, nose_x / (eye_dist * 0.65)))
    yaw_deg = math.degrees(math.asin(yaw_ratio))

    # 3. Pitch: вертикальное положение носа между глазами и ртом (типично ~0.52-0.58)
    face_vert = max(1.0, mouth_y)
    vert_ratio = nose_y / face_vert
    pitch_deg = (vert_ratio - 0.54) * 95.0

    return round(yaw_deg, 1), round(pitch_deg, 1), round(roll_deg, 1)


def analyze_face_image_quality(
    img_bgr: np.ndarray,
    bbox: Tuple[int, int, int, int],
    kps: Optional[np.ndarray] = None,
) -> Dict[str, Any]:
    """
    Контроль качества эталонного изображения лица:
    - освещённость и контраст области лица;
    - минимальный размер лица в пикселях;
    - допустимые углы поворота головы (yaw / pitch / roll).
    """
    h_img, w_img = img_bgr.shape[:2]
    bx, by, bw, bh = [int(v) for v in bbox]
    x1 = max(0, bx)
    y1 = max(0, by)
    x2 = min(w_img, bx + max(1, bw))
    y2 = min(h_img, by + max(1, bh))
    face_crop = img_bgr[y1:y2, x1:x2]

    errors: List[str] = []
    if bw < MIN_FACE_SIZE_PX or bh < MIN_FACE_SIZE_PX:
        errors.append(
            f"Лицо слишком маленькое ({bw}×{bh} px, требуется минимум {MIN_FACE_SIZE_PX}×{MIN_FACE_SIZE_PX} px)"
        )

    gray = cv2.cvtColor(face_crop if face_crop.size > 0 else img_bgr, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))

    if brightness < MIN_BRIGHTNESS:
        errors.append(
            f"Кадр слишком тёмный (яркость {brightness:.0f} < {MIN_BRIGHTNESS:.0f}). Улучшите освещение."
        )
    elif brightness > MAX_BRIGHTNESS:
        errors.append(
            f"Кадр пересвечен (яркость {brightness:.0f} > {MAX_BRIGHTNESS:.0f}). Уменьшите засветку."
        )
    if contrast < MIN_CONTRAST_STD:
        errors.append(
            f"Недостаточный контраст области лица ({contrast:.1f} < {MIN_CONTRAST_STD:.0f})."
        )

    yaw_deg, pitch_deg, roll_deg = estimate_head_pose_from_5pts(kps, bbox)
    if abs(yaw_deg) > MAX_YAW_DEG:
        errors.append(f"Слишком сильный поворот головы влево/вправо (yaw={yaw_deg}°, макс ±{MAX_YAW_DEG:.0f}°).")
    if abs(pitch_deg) > MAX_PITCH_DEG:
        errors.append(f"Слишком сильный наклон головы вверх/вниз (pitch={pitch_deg}°, макс ±{MAX_PITCH_DEG:.0f}°).")
    if abs(roll_deg) > MAX_ROLL_DEG:
        errors.append(f"Слишком сильный боковой наклон головы (roll={roll_deg}°, макс ±{MAX_ROLL_DEG:.0f}°).")

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "metrics": {
            "face_width": bw,
            "face_height": bh,
            "brightness": round(brightness, 1),
            "contrast": round(contrast, 1),
            "yaw_deg": yaw_deg,
            "pitch_deg": pitch_deg,
            "roll_deg": roll_deg,
        },
    }


async def find_duplicate_teacher_face(
    conn: asyncpg.Connection,
    embedding_bytes: bytes,
    target_teacher_id: int,
    threshold: float = DUPLICATE_SIMILARITY_THRESHOLD,
) -> Optional[Dict[str, Any]]:
    """
    Сравнивает новый вектор ArcFace со всеми эталонными векторами других преподавателей в БД
    для предотвращения ложных срабатываний («ложных двойников»).
    """
    vec = np.frombuffer(embedding_bytes, dtype=np.float32).copy()
    norm = float(np.linalg.norm(vec))
    if vec.size != 512 or norm <= 1e-6:
        return None
    vec = vec / norm

    rows = await conn.fetch(
        """
        SELECT tp.teacher_id, tp.embedding,
               TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name
        FROM public.teacher_photos tp
        JOIN public.people p ON p.mid = tp.teacher_id
        WHERE tp.teacher_id != $1 AND tp.embedding IS NOT NULL
        UNION ALL
        SELECT tb.teacher_id, tb.embedding,
               TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name
        FROM public.teacher_biometrics tb
        JOIN public.people p ON p.mid = tb.teacher_id
        WHERE tb.teacher_id != $1 AND tb.embedding IS NOT NULL;
        """,
        target_teacher_id,
    )

    best_match: Optional[Dict[str, Any]] = None
    best_sim = -1.0

    for r in rows:
        raw = r["embedding"]
        if not raw or len(raw) != 2048:
            continue
        other = np.frombuffer(raw, dtype=np.float32).copy()
        onorm = float(np.linalg.norm(other))
        if onorm <= 1e-6:
            continue
        other = other / onorm
        sim = float(np.dot(vec, other))
        if sim >= threshold and sim > best_sim:
            best_sim = sim
            best_match = {
                "teacher_id": r["teacher_id"],
                "full_name": r["full_name"] or f"Преподаватель #{r['teacher_id']}",
                "similarity": round(sim, 3),
            }

    return best_match


async def validate_teacher_photo_candidate(
    conn: asyncpg.Connection,
    camera_svc: Any,
    img_bgr: np.ndarray,
    target_teacher_id: int,
    *,
    force_confirm: bool = False,
) -> Tuple[bytes, Tuple[int, int, int, int], Dict[str, Any]]:
    """
    Полный конвейер валидации эталонного фото:
    1) детекция лица + 5 ключевых точек + ArcFace 512-D;
    2) контроль качества (размер, яркость, контраст, углы yaw/pitch/roll);
    3) проверка на «ложного двойника» среди других преподавателей.
    """
    emb_bytes, bbox, _score, kps = camera_svc.detect_best_face_details(img_bgr)
    vec = np.frombuffer(emb_bytes, dtype=np.float32)
    if float(np.linalg.norm(vec)) <= 1e-6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Лицо на изображении не обнаружено. Выберите четкую фронтальную фотографию.",
        )

    quality = analyze_face_image_quality(img_bgr, bbox, kps)
    if not quality["ok"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Фотография не прошла контроль качества: " + "; ".join(quality["errors"]),
        )

    dup = await find_duplicate_teacher_face(conn, emb_bytes, target_teacher_id)
    if dup is not None and not force_confirm:
        pct = round(dup["similarity"] * 100.0, 1)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Предупреждение о возможном двойнике: лицо слишком похоже на "
                f"{dup['full_name']} (#{dup['teacher_id']}, сходство {pct}%). "
                f"Подтвердите загрузку явно (force_confirm=true) или выберите другое фото."
            ),
            headers={"X-Argus-Error-Code": "DUPLICATE_FACE_WARNING"},
        )

    return emb_bytes, bbox, {"quality": quality["metrics"], "duplicate_warning": dup}
