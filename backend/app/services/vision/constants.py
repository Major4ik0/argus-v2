# -*- coding: utf-8 -*-
import os
import logging
from typing import Optional, Tuple
import cv2

try:
    cv2.setNumThreads(2)
except Exception:
    pass
try:
    cv2.setLogLevel(2)
except Exception:
    pass

logger = logging.getLogger("argus.camera")
logger.setLevel(logging.INFO)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PHOTOS_DIR = os.path.join(BASE_DIR, "uploads", "photos")
TEACHERS_DIR = os.path.join(BASE_DIR, "uploads", "teachers")
CACHE_FILE = os.path.join(TEACHERS_DIR, "face_cache_insightface.pkl")
os.makedirs(PHOTOS_DIR, exist_ok=True)
os.makedirs(TEACHERS_DIR, exist_ok=True)


def _resolve_model_paths() -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """
    Поиск путей к автономным моделям InsightFace Buffalo_l (det_10g.onnx / w600k_r50.onnx).
    Возвращает: (det_path, rec_path, models_dir) или (None, None, None).
    """
    search_dirs = [
        os.path.abspath("models/insightface/models/buffalo_l"),
        os.path.abspath("backend/models/insightface/models/buffalo_l"),
        "/app/models/insightface/models/buffalo_l",
        "/app/models/buffalo_l",
        "/app/models",
        os.path.join(BASE_DIR, "models", "insightface", "models", "buffalo_l"),
        os.path.join(BASE_DIR, "backend", "models", "insightface", "models", "buffalo_l"),
        os.path.abspath("./models/insightface/models/buffalo_l"),
        os.path.abspath("./models/buffalo_l"),
        os.path.abspath("./models"),
        os.path.expanduser("~/models/buffalo_l"),
        os.path.expanduser("~/.insightface/models/buffalo_l"),
    ]

    detector_names = ["det_10g.onnx", "det_500m.onnx"]
    recognizer_names = ["w600k_r50.onnx", "w600k_mbf.onnx"]

    for d in search_dirs:
        if not os.path.exists(d) or not os.path.isdir(d):
            continue

        try:
            files = os.listdir(d)
        except Exception:
            continue

        det_path = None
        rec_path = None

        for det_name in detector_names:
            p = os.path.join(d, det_name)
            if os.path.exists(p):
                det_path = p
                break

        for rec_name in recognizer_names:
            p = os.path.join(d, rec_name)
            if os.path.exists(p):
                rec_path = p
                break

        if not det_path:
            for f in files:
                fl = f.lower()
                if fl.endswith(".onnx") and (fl.startswith("det_") or "det_10g" in fl or "det_500m" in fl):
                    det_path = os.path.join(d, f)
                    break

        if not rec_path:
            for f in files:
                fl = f.lower()
                if fl.endswith(".onnx") and any(k in fl for k in ("w600k", "r50", "mbf", "arcface", "glint")):
                    rec_path = os.path.join(d, f)
                    break

        if det_path and rec_path:
            return det_path, rec_path, d

    return None, None, None
