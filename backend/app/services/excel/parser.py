# -*- coding: utf-8 -*-
import io
import re
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
import openpyxl

from .constants import _SKIP_VALUES, _SLOT_TO_PAIR, _TYPE_ALIASES, _XLS_EPOCH, _XLRD_AVAILABLE

if _XLRD_AVAILABLE:
    import xlrd  # type: ignore


def load_sheet(file_bytes: bytes, filename: str) -> List[List[Any]]:
    fname_lower = filename.lower()
    if fname_lower.endswith(".xls") and not fname_lower.endswith(".xlsx"):
        return load_xls(file_bytes)
    return load_xlsx(file_bytes)


def load_xlsx(file_bytes: bytes) -> List[List[Any]]:
    wb = openpyxl.load_workbook(filename=io.BytesIO(file_bytes), data_only=True)
    ws = wb.active

    merged_ranges = list(ws.merged_cells.ranges)
    for merge_range in merged_ranges:
        top_left_value = ws.cell(merge_range.min_row, merge_range.min_col).value
        ws.unmerge_cells(str(merge_range))
        for row in range(merge_range.min_row, merge_range.max_row + 1):
            for col in range(merge_range.min_col, merge_range.max_col + 1):
                ws.cell(row, col).value = top_left_value

    return [list(row) for row in ws.iter_rows(values_only=True)]


def load_xls(file_bytes: bytes) -> List[List[Any]]:
    if not _XLRD_AVAILABLE:
        raise ImportError(
            "Для чтения файлов .xls необходима библиотека xlrd. "
            "Установите её: pip install xlrd==1.2.0"
        )
    book = xlrd.open_workbook(file_contents=file_bytes)
    sheet = book.sheet_by_index(0)

    data: List[List[Any]] = []
    for row_idx in range(sheet.nrows):
        row_data: List[Any] = []
        for col_idx in range(sheet.ncols):
            cell = sheet.cell(row_idx, col_idx)
            if cell.ctype == 3:
                try:
                    dt_tuple = xlrd.xldate_as_tuple(cell.value, book.datemode)
                    row_data.append(datetime(*dt_tuple[:6]).date() if dt_tuple[0] else None)
                except Exception:
                    row_data.append(cell.value)
            else:
                row_data.append(cell.value)
        data.append(row_data)
    return data


def clean_cell(val: Any) -> str:
    if val is None:
        return ""
    return re.sub(r"\s{2,}", " ", str(val).strip())


def normalize_yo(s: str) -> str:
    return s.replace("ё", "е").replace("Ё", "Е")


def parse_weekday(val: Any) -> Optional[int]:
    if not val:
        return None
    s = str(val).lower().strip()
    weekday_map = {
        "понедельник": 1, "пн": 1,
        "вторник": 2, "вт": 2,
        "среда": 3, "ср": 3,
        "четверг": 4, "чт": 4,
        "пятница": 5, "пт": 5,
        "суббота": 6, "сб": 6,
        "воскресенье": 7, "вс": 7,
    }
    for k, v in weekday_map.items():
        if k in s:
            return v
    return None


def parse_excel_date(val: Any) -> Optional[date]:
    if val is None:
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    if isinstance(val, float) and val > 1:
        try:
            return _XLS_EPOCH + timedelta(days=int(val))
        except Exception:
            return None
    s = str(val).strip()

    match = re.search(r"(\d{1,2})[./](\d{1,2})[./](\d{2,4})", s)
    if match:
        day_val, month_val, year_val = int(match.group(1)), int(match.group(2)), int(match.group(3))
        if year_val < 100:
            year_val += 2000
        try:
            return date(year_val, month_val, day_val)
        except ValueError:
            pass

    for fmt in ("%d.%m.%Y", "%d.%m.%y", "%Y-%m-%d"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    return None


def parse_slot(val: str) -> Optional[int]:
    v = val.strip()
    if v in _SLOT_TO_PAIR:
        return _SLOT_TO_PAIR[v]
    normalized = re.sub(r"\s*[-–—]\s*", "-", v)
    return _SLOT_TO_PAIR.get(normalized)


def extract_group_name(raw: str) -> Optional[str]:
    if not raw:
        return None
    m = re.search(r"\b(\d{4,5})\b", raw)
    if m:
        return m.group(1)
    m = re.search(r"\b(\d{1,3}/\d+[А-ЯЁа-яёA-Z]+)\b", raw)
    if m:
        return m.group(1)
    m = re.search(r"\b(\d{1,3}[А-ЯЁа-яёA-Z]{1,3})\b", raw)
    if m:
        return m.group(1)
    tokens = raw.split()
    return tokens[0] if tokens else None


def parse_subject(text: str) -> Optional[Dict[str, Any]]:
    text = text.strip()
    if not text or text.lower() in _SKIP_VALUES:
        return None

    lesson_num: Optional[int] = None
    m_lesson = re.search(r"[ТT]:\s*(\d+)", text, re.IGNORECASE)
    if m_lesson:
        lesson_num = int(m_lesson.group(1))

    type_letter = "л"
    m_type = re.search(r"_([А-ЯЁA-Zа-яёa-z]{1,3})\d*", text)
    if m_type:
        type_letter = m_type.group(1).lower()

    course_key = text
    if "_" in text:
        course_key = text.split("_")[0].strip()
    elif " " in text:
        course_key = text.split()[0].strip()

    if "," in course_key:
        course_key = course_key.split(",")[0].strip()

    if not course_key:
        return None

    return {
        "course_key": course_key,
        "type_letter": type_letter,
        "lesson_num": lesson_num,
    }


def parse_teacher(text: str) -> Optional[Tuple[str, str, str]]:
    text = text.strip()
    if not text or text.lower() in _SKIP_VALUES:
        return None

    m = re.search(
        r"([А-ЯЁа-яё][А-ЯЁа-яё\-]+)\s+([А-ЯЁа-яёA-Z])\.?\s*([А-ЯЁа-яёA-Z])\.?",
        text,
    )
    if not m:
        return None

    return (
        normalize_yo(m.group(1).lower()),
        normalize_yo(m.group(2).lower()),
        normalize_yo(m.group(3).lower()),
    )


def resolve_type(type_letter: str, types_map: Dict[str, int], default_type_id: int = 51) -> int:
    if not type_letter:
        return default_type_id
    tl = type_letter.lower().strip()
    if tl in types_map:
        return types_map[tl]
    for candidate in _TYPE_ALIASES.get(tl, ()):
        if candidate in types_map:
            return types_map[candidate]
    return default_type_id


def fuzzy_group_lookup(name: str, groups_map: Dict[str, int]) -> Optional[int]:
    m = re.search(r"\d{3,5}", name)
    if not m:
        return None
    digits = m.group(0)
    if digits in groups_map:
        return groups_map[digits]
    for key, gid in groups_map.items():
        if key.startswith(digits) or digits.startswith(key):
            return gid
    return None


def fuzzy_course_lookup(course_key: str, courses_map: Dict[str, int]) -> Optional[int]:
    key_lower = course_key.lower().strip()
    if key_lower in courses_map:
        return courses_map[key_lower]
    for db_key, cid in courses_map.items():
        if db_key.startswith(key_lower) or key_lower.startswith(db_key):
            return cid
    return None


def lookup_teacher(teacher_key: Tuple[str, str, str], caches: Dict[str, Any]) -> Optional[int]:
    mid = caches["teachers"].get(teacher_key)
    if mid:
        return mid
    return caches["teachers2"].get((teacher_key[0], teacher_key[1]))
