# -*- coding: utf-8 -*-
"""Совместимый фасад для сервиса Excel (перенесён в app.services.excel)."""

from .excel import (
    ExcelService,
    _SKIP_VALUES,
    _SLOT_TO_PAIR,
    _TYPE_ALIASES,
    _XLS_EPOCH,
    _XLRD_AVAILABLE,
)

__all__ = [
    "ExcelService",
    "_SKIP_VALUES",
    "_SLOT_TO_PAIR",
    "_TYPE_ALIASES",
    "_XLS_EPOCH",
    "_XLRD_AVAILABLE",
]
