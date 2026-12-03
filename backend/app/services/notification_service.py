# backend/app/services/notification_service.py
# -*- coding: utf-8 -*-
import json
import logging
import re
from datetime import date
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple

import asyncpg

from ..core.calendar_utils import extract_pair_number
from .pg_event_bus import CHANNEL_SETTINGS_SYNC, broadcast_cluster_event

logger = logging.getLogger("argus.notifications")

_CYR_TO_LAT = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
    "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch",
    "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
}


def _translit(text: str) -> str:
    s = (text or "").strip().lower().replace("ё", "е")
    return "".join(_CYR_TO_LAT.get(ch, ch) for ch in s)


def _normalize_ru(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower().replace("ё", "е"))


def _person_variants(lastname: str, firstname: str, patronymic: str) -> Tuple[Set[str], str, str]:
    """
    Возвращает набор нормализованных строковых представлений ФИО, транслитерированную
    фамилию и инициалы для сопоставления доменного логина с преподавателем в public.people.
    """
    ln = _normalize_ru(lastname)
    fn = _normalize_ru(firstname)
    pn = _normalize_ru(patronymic)

    variants: Set[str] = set()
    if ln:
        variants.add(ln)
        if fn and pn:
            variants.add(f"{ln} {fn} {pn}")
            variants.add(f"{ln} {fn[0]}.{pn[0]}.")
            variants.add(f"{ln} {fn[0]}.{pn[0]}")
            variants.add(f"{ln} {fn[0]} {pn[0]}")
        elif fn:
            variants.add(f"{ln} {fn}")
            variants.add(f"{ln} {fn[0]}.")
            variants.add(f"{ln} {fn[0]}")

    lat_ln = re.sub(r"[^a-z]", "", _translit(ln))
    lat_initials = ""
    if fn:
        lat_initials += re.sub(r"[^a-z]", "", _translit(fn[0]))[:1]
    if pn:
        lat_initials += re.sub(r"[^a-z]", "", _translit(pn[0]))[:1]
    return variants, lat_ln, lat_initials


def _extract_login_surname_and_initials(username: str) -> Tuple[str, str]:
    """Извлекает фамилию и инициалы из доменного логина вида 24-zhuravlev.a.d или ivanov.i.i."""
    clean = (username or "").strip().lower()
    if "\\" in clean:
        clean = clean.rsplit("\\", 1)[1]
    if "@" in clean:
        clean = clean.split("@", 1)[0]
    clean = re.sub(r"^\d+[-_]", "", clean)
    parts = [re.sub(r"[^a-zа-яё]", "", p) for p in re.split(r"[._-]+", clean) if p]
    if not parts:
        return "", ""
    surname = _translit(parts[0])
    initials = "".join(_translit(p)[:1] for p in parts[1:3] if p)
    return surname, initials


async def ensure_notification_tables(conn: asyncpg.Connection) -> None:
    await conn.execute(
        """
        CREATE TABLE IF NOT EXISTS public.argus_notifications (
            id BIGSERIAL PRIMARY KEY,
            recipient_username VARCHAR(100) NOT NULL,
            teacher_id INTEGER,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            change_type VARCHAR(64) NOT NULL DEFAULT 'schedule_change',
            sheid INTEGER,
            event_date DATE,
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
            is_read BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_argus_notif_user_read
            ON public.argus_notifications (LOWER(recipient_username), is_read, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_argus_notif_teacher
            ON public.argus_notifications (teacher_id, created_at DESC);
        """
    )


async def resolve_matched_teacher_ids_for_user(
    conn: asyncpg.Connection,
    username: str,
    full_name: str = "",
) -> List[int]:
    """Сопоставляет авторизованного пользователя из argus_users с преподавателем в public.people."""
    clean_user = (username or "").strip().lower()
    clean_name = _normalize_ru(full_name)
    login_surname, login_initials = _extract_login_surname_and_initials(clean_user)

    rows = await conn.fetch(
        """
        SELECT p.mid, p.lastname, p.firstname, p.patronymic
        FROM public.people p
        WHERE p.lastname IS NOT NULL AND TRIM(p.lastname) <> '';
        """
    )

    matched: List[int] = []
    for r in rows:
        variants, lat_ln, lat_inits = _person_variants(
            r["lastname"] or "", r["firstname"] or "", r["patronymic"] or ""
        )
        if clean_name and clean_name in variants:
            matched.append(int(r["mid"]))
            continue
        if login_surname and lat_ln and login_surname == lat_ln:
            if not login_initials or not lat_inits or lat_inits.startswith(login_initials):
                matched.append(int(r["mid"]))
    return matched


async def _find_recipients_for_teachers(
    conn: asyncpg.Connection,
    teacher_ids: Sequence[int],
) -> Dict[int, List[str]]:
    clean_ids = sorted({int(tid) for tid in teacher_ids if tid})
    if not clean_ids:
        return {}

    people_rows = await conn.fetch(
        """
        SELECT mid, lastname, firstname, patronymic
        FROM public.people
        WHERE mid = ANY($1::int[]);
        """,
        clean_ids,
    )
    user_rows = await conn.fetch(
        """
        SELECT username, full_name
        FROM public.argus_users
        WHERE is_active = TRUE;
        """
    )

    parsed_users = []
    for u in user_rows:
        uname = str(u["username"]).strip().lower()
        ufull = _normalize_ru(u["full_name"] or "")
        ls, li = _extract_login_surname_and_initials(uname)
        parsed_users.append((uname, ufull, ls, li))

    mapping: Dict[int, List[str]] = {tid: [] for tid in clean_ids}
    for pr in people_rows:
        tid = int(pr["mid"])
        variants, lat_ln, lat_inits = _person_variants(
            pr["lastname"] or "", pr["firstname"] or "", pr["patronymic"] or ""
        )
        for uname, ufull, ls, li in parsed_users:
            matched = False
            if ufull and ufull in variants:
                matched = True
            elif ls and lat_ln and ls == lat_ln:
                if not li or not lat_inits or lat_inits.startswith(li):
                    matched = True
            if matched and uname not in mapping[tid]:
                mapping[tid].append(uname)
    return mapping


async def snapshot_lesson_context(
    conn: asyncpg.Connection,
    sheid: int,
) -> Optional[Dict[str, Any]]:
    """Собирает читаемый контекст пары для журнала аудита и уведомлений преподавателей."""
    row = await conn.fetchrow(
        """
        SELECT s.sheid, s.cid, s.gid, s.teacher_mid, s.rid, s.sh_var_id,
               s.day_of_week, s.period, s.lesson_num,
               COALESCE(NULLIF(TRIM(c.alias), ''), NULLIF(TRIM(c.title), ''), 'Дисциплина') AS discipline,
               COALESCE(NULLIF(TRIM(g.name), ''), 'Группа') AS group_name,
               p.short_time AS period_short_time, p.name AS period_name, v.sh_var_name
        FROM public.nnz_schedule s
        LEFT JOIN public.courses c ON c.cid = s.cid
        LEFT JOIN public.groupname g ON g.gid = s.gid
        LEFT JOIN public.nnz_schedule_variants v ON v.sh_var_id = s.sh_var_id
        LEFT JOIN public.periods p ON p.lid = s.period
        WHERE s.sheid = $1
        FOR UPDATE OF s;
        """,
        sheid,
    )
    if not row:
        return None

    rids = [int(x) for x in (row["rid"] or []) if x]
    rooms_str = ""
    if rids:
        room_rows = await conn.fetch(
            """
            SELECT COALESCE(NULLIF(TRIM(short_name), ''), NULLIF(TRIM(name), '')) AS room_name
            FROM public.rooms
            WHERE rid = ANY($1::int[])
            ORDER BY room_name;
            """,
            rids,
        )
        rooms_str = ", ".join(r["room_name"] for r in room_rows if r["room_name"])

    tmids = [int(x) for x in (row["teacher_mid"] or []) if x]
    teachers_str = ""
    if tmids:
        t_rows = await conn.fetch(
            "SELECT lastname, firstname, patronymic FROM public.people WHERE mid = ANY($1::int[]);",
            tmids,
        )
        t_names = []
        for tr in t_rows:
            ln = (tr["lastname"] or "").strip()
            fn = (tr["firstname"] or "").strip()
            pn = (tr["patronymic"] or "").strip()
            initials = f"{fn[0]}." if fn else ""
            if pn:
                initials += f"{pn[0]}."
            t_names.append(f"{ln} {initials}".strip())
        teachers_str = ", ".join(t_names)

    pair_num = (
        extract_pair_number(row["period_short_time"])
        or extract_pair_number(row["period_name"])
        or row["period"]
    )

    return {
        "sheid": int(row["sheid"]),
        "teacher_mids": tmids,
        "teacher_names": teachers_str,
        "discipline": row["discipline"],
        "group_name": row["group_name"],
        "rooms": rooms_str,
        "day_of_week": row["day_of_week"],
        "pair": pair_num,
        "variant_name": row["sh_var_name"] or "",
    }


def build_human_lesson_summary(
    ctx: Optional[Dict[str, Any]],
    *,
    event_date: Optional[str] = None,
    extra: Optional[str] = None,
) -> str:
    if not ctx:
        return extra or ""
    parts = []
    if ctx.get("discipline"):
        parts.append(f"Дисциплина: {ctx['discipline']}")
    if ctx.get("group_name"):
        parts.append(f"Группа: {ctx['group_name']}")
    if ctx.get("rooms"):
        parts.append(f"Ауд.: {ctx['rooms']}")
    if event_date:
        parts.append(f"Дата: {event_date}")
    elif ctx.get("variant_name"):
        parts.append(f"Неделя: {ctx['variant_name']}")
    if ctx.get("pair"):
        parts.append(f"{ctx['pair']} пара")
    if extra:
        parts.append(extra)
    return " · ".join(parts)


async def notify_schedule_change_for_teachers(
    conn: asyncpg.Connection,
    *,
    teacher_ids: Iterable[int],
    change_type: str,
    title: str,
    message: str,
    sheid: Optional[int] = None,
    event_date: Optional[date] = None,
    details: Optional[Dict[str, Any]] = None,
) -> int:
    """
    Создает персональные уведомления для преподавателей в public.argus_notifications
    и доставляет их в реальном времени по WebSocket через pg_event_bus.
    """
    clean_tids = sorted({int(tid) for tid in teacher_ids if tid})
    if not clean_tids:
        return 0

    await ensure_notification_tables(conn)
    rec_map = await _find_recipients_for_teachers(conn, clean_tids)
    created_items: List[Dict[str, Any]] = []
    seen_pairs: Set[Tuple[str, int]] = set()
    details_json = json.dumps(details or {}, ensure_ascii=False, default=str)

    for tid in clean_tids:
        recipients = rec_map.get(tid, [])
        if not recipients:
            # Сохраняем запись с teacher_id, чтобы преподаватель увидел уведомление при следующем входе
            row = await conn.fetchrow(
                """
                INSERT INTO public.argus_notifications (
                    recipient_username, teacher_id, title, message,
                    change_type, sheid, event_date, details_json
                ) VALUES ('', $1, $2, $3, $4, $5, $6, $7::jsonb)
                RETURNING id, recipient_username, teacher_id, title, message,
                          change_type, sheid, event_date, details_json, is_read, created_at;
                """,
                tid,
                title[:255],
                message,
                change_type[:64],
                sheid,
                event_date,
                details_json,
            )
            created_items.append(_row_to_notif(row))
            continue

        for uname in recipients:
            if (uname, tid) in seen_pairs:
                continue
            seen_pairs.add((uname, tid))
            row = await conn.fetchrow(
                """
                INSERT INTO public.argus_notifications (
                    recipient_username, teacher_id, title, message,
                    change_type, sheid, event_date, details_json
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
                RETURNING id, recipient_username, teacher_id, title, message,
                          change_type, sheid, event_date, details_json, is_read, created_at;
                """,
                uname,
                tid,
                title[:255],
                message,
                change_type[:64],
                sheid,
                event_date,
                details_json,
            )
            created_items.append(_row_to_notif(row))

    if created_items:
        try:
            await broadcast_cluster_event(
                {
                    "event": "TEACHER_NOTIFICATION",
                    "notifications": created_items,
                },
                conn=conn,
                channel=CHANNEL_SETTINGS_SYNC,
            )
        except Exception as exc:
            logger.debug("Ошибка WS рассылки TEACHER_NOTIFICATION: %s", exc)

    return len(created_items)


def _row_to_notif(row: asyncpg.Record) -> Dict[str, Any]:
    raw_details = row["details_json"]
    if isinstance(raw_details, str):
        try:
            raw_details = json.loads(raw_details)
        except Exception:
            raw_details = {}
    return {
        "id": row["id"],
        "recipient_username": (row["recipient_username"] or "").strip().lower(),
        "teacher_id": row["teacher_id"],
        "title": row["title"],
        "message": row["message"],
        "change_type": row["change_type"],
        "sheid": row["sheid"],
        "event_date": row["event_date"].isoformat() if row["event_date"] else None,
        "details": raw_details if isinstance(raw_details, dict) else {},
        "is_read": bool(row["is_read"]),
        "created_at": row["created_at"].strftime("%Y-%m-%d %H:%M:%S") if row["created_at"] else "",
    }


async def list_notifications_for_user(
    conn: asyncpg.Connection,
    *,
    username: str,
    full_name: str = "",
    limit: int = 30,
) -> Dict[str, Any]:
    await ensure_notification_tables(conn)
    uname = (username or "").strip().lower()
    matched_tids = await resolve_matched_teacher_ids_for_user(conn, uname, full_name)

    rows = await conn.fetch(
        """
        SELECT id, recipient_username, teacher_id, title, message,
               change_type, sheid, event_date, details_json, is_read, created_at
        FROM public.argus_notifications
        WHERE LOWER(recipient_username) = $1
           OR (recipient_username = '' AND teacher_id = ANY($2::int[]))
        ORDER BY created_at DESC, id DESC
        LIMIT $3;
        """,
        uname,
        matched_tids or [-1],
        max(1, min(limit, 100)),
    )
    items = [_row_to_notif(r) for r in rows]
    unread_count = sum(1 for item in items if not item["is_read"])
    return {
        "matched_teacher_ids": matched_tids,
        "unread_count": unread_count,
        "items": items,
    }


async def mark_notifications_read(
    conn: asyncpg.Connection,
    *,
    username: str,
    full_name: str = "",
    notification_id: Optional[int] = None,
) -> int:
    await ensure_notification_tables(conn)
    uname = (username or "").strip().lower()
    matched_tids = await resolve_matched_teacher_ids_for_user(conn, uname, full_name)
    if notification_id is not None:
        res = await conn.execute(
            """
            UPDATE public.argus_notifications
            SET is_read = TRUE
            WHERE id = $1
              AND (LOWER(recipient_username) = $2 OR (recipient_username = '' AND teacher_id = ANY($3::int[])));
            """,
            notification_id,
            uname,
            matched_tids or [-1],
        )
    else:
        res = await conn.execute(
            """
            UPDATE public.argus_notifications
            SET is_read = TRUE
            WHERE is_read = FALSE
              AND (LOWER(recipient_username) = $1 OR (recipient_username = '' AND teacher_id = ANY($2::int[])));
            """,
            uname,
            matched_tids or [-1],
        )
    try:
        return int(res.split()[-1])
    except Exception:
        return 0
