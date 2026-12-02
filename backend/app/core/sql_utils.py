# -*- coding: utf-8 -*-
"""Общие SQL-фрагменты для совместимых чтений из внешних таблиц СПО «Образование-МО»."""

MILITARY_RANK_TITLE_EXPR = """
CASE
    WHEN mr.id_mil_rank IS NOT NULL
         AND mr.id_mil_rank <> 212
         AND LOWER(COALESCE(TRIM(mr.title), '')) <> 'без звания'
    THEN NULLIF(TRIM(mr.title), '')
    ELSE NULL
END
""".strip()

MILITARY_RANK_SHORT_EXPR = """
CASE
    WHEN mr.id_mil_rank IS NOT NULL
         AND mr.id_mil_rank <> 212
         AND LOWER(COALESCE(TRIM(mr.title), '')) <> 'без звания'
    THEN NULLIF(TRIM(mr.short_title), '')
    ELSE NULL
END
""".strip()
