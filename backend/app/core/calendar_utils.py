# -*- coding: utf-8 -*-
import calendar
import re
from datetime import date, datetime, timedelta
from typing import Tuple, Dict, Any, Optional

from .time_format import local_today


def get_academic_week_base_monday(acad_start_year: int) -> date:
    """Возвращает понедельник 1-й учебной недели (недели, на которую приходится 1 сентября)."""
    sept1 = date(acad_start_year, 9, 1)
    return sept1 - timedelta(days=sept1.isoweekday() - 1)


def parse_variant_week_start(
    sh_var_name: Optional[str],
    default_acad_start_year: Optional[int] = None,
) -> Optional[date]:
    """
    Извлекает дату понедельника учебной недели из названия варианта расписания.
    Поддерживает форматы:
      - 'Неделя 14 (30.11.2026 - 06.12.2026)' -> 2026-11-30
      - 'Вариант расписания 3 неделя 2026-2027' -> понедельник 3-й недели 2026-2027 уч. года
      - 'Неделя 5' -> понедельник 5-й недели default_acad_start_year
    """
    if not sh_var_name:
        return None
    name = str(sh_var_name).strip()

    # 1. Явная дата в скобках: (DD.MM.YYYY ...)
    m_date = re.search(r"\((\d{2})\.(\d{2})\.(\d{4})", name)
    if m_date:
        try:
            d = date(int(m_date.group(3)), int(m_date.group(2)), int(m_date.group(1)))
            return d - timedelta(days=d.isoweekday() - 1)
        except ValueError:
            pass

    # Определяем учебный год из названия, если указан (например, 2026-2027)
    acad_year = default_acad_start_year
    m_yr = re.search(r"(\d{4})\s*[-/]\s*\d{4}", name)
    if m_yr:
        acad_year = int(m_yr.group(1))
    if acad_year is None:
        today = local_today()
        acad_year = today.year if today.month >= 9 else today.year - 1

    # 2. 'Вариант расписания N неделя ...'
    m_var_week = re.search(r"расписания\s+(\d+)\s+недел", name, re.IGNORECASE)
    if m_var_week:
        week_num = max(1, int(m_var_week.group(1)))
        return get_academic_week_base_monday(acad_year) + timedelta(weeks=week_num - 1)

    # 3. 'Неделя N'
    m_week = re.search(r"недел[яи]\s+(\d+)", name, re.IGNORECASE)
    if m_week:
        week_num = max(1, int(m_week.group(1)))
        return get_academic_week_base_monday(acad_year) + timedelta(weeks=week_num - 1)

    return None


def get_month_bounds(year: int, month: int) -> Tuple[date, date]:
    """Возвращает первый и последний день указанного месяца."""
    last_day_num = calendar.monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day_num)


def get_academic_year_info(target_date: date) -> Dict[str, Any]:
    """
    Определяет учебный год по дате (учебный год стартует 1 сентября).
    """
    year = target_date.year
    if target_date.month >= 9:
        start_year = year
        end_year = year + 1
    else:
        start_year = year - 1
        end_year = year

    return {
        "start_year": start_year,
        "end_year": end_year,
        "academic_year_start": date(start_year, 9, 1),
        "study_year_full": f"{start_year}-{end_year}"
    }

def format_period_time(start_minutes: Optional[int], stop_minutes: Optional[int]) -> str:
    """Конвертирует минуты от начала дня в формат '09:00 - 10:35'."""
    if start_minutes is None or stop_minutes is None:
        return ""
    start_h, start_m = divmod(start_minutes, 60)
    stop_h, stop_m = divmod(stop_minutes, 60)
    return f"{start_h:02d}:{start_m:02d} - {stop_h:02d}:{stop_m:02d}"


def extract_pair_number(short_time: Optional[str]) -> Optional[int]:
    """Извлекает порядковый номер пары из строки вида '1 пара' или '1-я'."""
    if not short_time:
        return None
    match = re.search(r'\d+', str(short_time))
    return int(match.group(0)) if match else None


def resolve_faculty(fac_str: Optional[str], db_color: Optional[str] = None) -> Tuple[str, str]:
    """
    Сопоставление названия факультета и цвета из БД или канонической палитры:
    АСУ, РЭС (#FFAAFF), ПиПК (#FFFF00), СФ (#AAFF00), ВВОТП (#95E7FF).
    """
    if not fac_str:
        return "АСУ, РЭС", (db_color if db_color else "#FFAAFF")
    s = fac_str.upper()
    if "АСУ" in s or "РЭС" in s:
        name = "АСУ, РЭС"
        default_c = "#FFAAFF"
    elif "ПИПК" in s or "ППК" in s:
        name = "ПиПК"
        default_c = "#FFFF00"
    elif "СФ" in s:
        name = "СФ"
        default_c = "#AAFF00"
    elif "ВВОТП" in s or "ВВ" in s:
        name = "ВВОТП"
        default_c = "#95E7FF"
    else:
        name = fac_str
        default_c = "#FFAAFF"

    color = db_color if (db_color and db_color.strip()) else default_c
    return name, color
