# -*- coding: utf-8 -*-
import os
import time
from typing import Any, Optional, Tuple
import cv2
import numpy as np


def write_shared_frames_to_disk(
    path_images: str,
    jpeg_bytes: Optional[bytes],
    is_live: bool,
    raw_frame: Optional[np.ndarray],
) -> None:
    """Атомарно публикует live JPEG (с оверлеем) и чистый raw-кадр на общий том для API-воркеров."""
    try:
        if is_live and jpeg_bytes:
            live_tmp = os.path.join(path_images, ".vision_live.jpg.tmp")
            live_dst = os.path.join(path_images, ".vision_live.jpg")
            with open(live_tmp, "wb") as f:
                f.write(jpeg_bytes)
            os.replace(live_tmp, live_dst)

        if raw_frame is not None and raw_frame.size > 0:
            ok, raw_jpg = cv2.imencode(".jpg", raw_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
            if ok:
                raw_tmp = os.path.join(path_images, ".vision_raw.jpg.tmp")
                raw_dst = os.path.join(path_images, ".vision_raw.jpg")
                with open(raw_tmp, "wb") as f:
                    f.write(raw_jpg.tobytes())
                os.replace(raw_tmp, raw_dst)
    except Exception:
        pass


def read_shared_live_frame(path_images: str, max_age_sec: float = 10.0) -> Optional[Tuple[bytes, Tuple[Any, ...], bool]]:
    live_path = os.path.join(path_images, ".vision_live.jpg")
    try:
        if os.path.exists(live_path):
            st = os.stat(live_path)
            if (time.time() - st.st_mtime) <= max_age_sec:
                with open(live_path, "rb") as f:
                    data = f.read()
                if data:
                    return data, ("worker_live", st.st_mtime_ns), True
    except Exception:
        pass
    return None


def read_shared_raw_snapshot(path_images: str, max_age_sec: float = 10.0) -> Optional[np.ndarray]:
    raw_path = os.path.join(path_images, ".vision_raw.jpg")
    try:
        if os.path.exists(raw_path) and (time.time() - os.stat(raw_path).st_mtime) <= max_age_sec:
            img = cv2.imread(raw_path)
            if img is not None and img.size > 0:
                return img
    except Exception:
        pass
    return None
