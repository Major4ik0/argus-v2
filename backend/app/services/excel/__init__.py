# -*- coding: utf-8 -*-
"""Пакет импорта и экспорта расписания Excel (декомпозиция excel_service.py)."""

from .constants import _SKIP_VALUES, _SLOT_TO_PAIR, _TYPE_ALIASES, _XLS_EPOCH, _XLRD_AVAILABLE
from .service import ExcelService

__all__ = [
    "ExcelService",
    "_SKIP_VALUES",
    "_SLOT_TO_PAIR",
    "_TYPE_ALIASES",
    "_XLS_EPOCH",
    "_XLRD_AVAILABLE",
]
