# -*- coding: utf-8 -*-
"""Совместимый фасад для модулей видеоаналитики (перенесён в app.services.vision)."""

from .vision import (
    CACHE_FILE,
    FaceRecognitionCamera,
    FaceRecognitionManager,
    InsightFaceVision,
    KioskWebSocketManager,
    PHOTOS_DIR,
    TEACHERS_DIR,
    _resolve_model_paths,
    camera_service,
    face_recognition_service,
    is_valid_face_geometry,
    logger,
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
