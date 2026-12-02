# -*- coding: utf-8 -*-
"""Пакет видеоаналитики и биометрии АРГУС (декомпозиция camera.py)."""

from .constants import PHOTOS_DIR, TEACHERS_DIR, CACHE_FILE, _resolve_model_paths, logger
from .geometry import is_valid_face_geometry
from .insightface_engine import InsightFaceVision
from .ws_manager import KioskWebSocketManager
from .service import (
    FaceRecognitionCamera,
    FaceRecognitionManager,
    camera_service,
    face_recognition_service,
)

__all__ = [
    "PHOTOS_DIR",
    "TEACHERS_DIR",
    "CACHE_FILE",
    "logger",
    "_resolve_model_paths",
    "is_valid_face_geometry",
    "InsightFaceVision",
    "KioskWebSocketManager",
    "FaceRecognitionCamera",
    "FaceRecognitionManager",
    "camera_service",
    "face_recognition_service",
]
