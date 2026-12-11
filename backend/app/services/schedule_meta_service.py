from ..core.time_format import format_local_timestamp, iso_timestamp, local_today
# backend/app/services/schedule_meta_service.py
# -*- coding: utf-8 -*-
import json
import logging
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

import asyncpg

from ..core.calendar_utils import (
    extract_pair_number,
    get_academic_week_base_monday,
    parse_variant_week_start,
)

logger = logging.getLogger("argus.schedule_meta")


async def ensure_stage2_tables(conn: asyncpg.Connection) -> None:
    """Безопасная инициализация служебных таблиц Этапа 2 (без изменения DDL внешних таблиц)."""
    await conn.execute(
        """
        CREATE TABLE IF NOT EXISTS public.argus_variant_calendar (
            variant_id INTEGER PRIMARY KEY,
            week_start DATE NOT NULL,
            week_end DATE NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS public.argus_import_batches (
            import_batch_id VARCHAR(64) PRIMARY KEY,
            filename VARCHAR(255) NOT NULL DEFAULT '',
            actor_username VARCHAR(100) NOT NULL DEFAULT 'system',
            target_variant_id INTEGER,
            target_variant_name VARCHAR(255),
            imported_count INTEGER NOT NULL DEFAULT 0,
            updated_count INTEGER NOT NULL DEFAULT 0,
            status VARCHAR(32) NOT NULL DEFAULT 'applied',
            snapshot_json JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            rolled_back_at TIMESTAMP WITH TIME ZONE,
            rolled_back_by VARCHAR(100)
        );

        CREATE INDEX IF NOT EXISTS idx_argus_import_batches_created
            ON public.argus_import_batches (created_at DESC);

        CREATE TABLE IF NOT EXISTS public.argus_operational_alerts (
            id BIGSERIAL PRIMARY KEY,
            sheid INTEGER,
            event_date DATE NOT NULL,
            change_type VARCHAR(64) NOT NULL,
            title VARCHAR(255) NOT NULL,
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
            actor_username VARCHAR(100) NOT NULL DEFAULT '',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_argus_ops_alerts_date
            ON public.argus_operational_alerts (event_date DESC, created_at DESC);
        """
    )


async def sync_variant_calendar(conn: asyncpg.Connection) -> None:
    """
    Первичная безопасная инициализация argus_variant_calendar для существующих вариантов.
    Существующие записи в argus_variant_calendar НЕ перезаписываются (ON CONFLICT DO NOTHING).
    """
    await ensure_stage2_tables(conn)

    years = await conn.fetch("SELECT school_year, name, number FROM public.studyyears;")
    year_by_syid: Dict[int, int] = {}
    for yr in years:
        sy = yr["school_year"]
        parsed_year: Optional[int] = None
        for cand in (yr.get("name"), yr.get("number")):
            s = str(cand or "").strip()
            if s.isdigit():
                num = int(s)
                if num < 100:
                    num = 2000 + num
                if 2000 <= num <= 2100:
                    parsed_year = num
                    break
        if parsed_year is not None:
            year_by_syid[sy] = parsed_year

    rows = await conn.fetch(
        """
        SELECT nsv.sh_var_id, nsv.sh_var_name, nsv.s_year_id
        FROM public.nnz_schedule_variants nsv
        LEFT JOIN public.argus_variant_calendar avc ON avc.variant_id = nsv.sh_var_id
        WHERE avc.variant_id IS NULL
          AND nsv.sh_var_name IS NOT NULL;
        """
    )
    for r in rows:
        sy = r["s_year_id"]
        fallback_year = year_by_syid.get(sy)
        ws = parse_variant_week_start(r["sh_var_name"], default_acad_start_year=fallback_year)
        if ws is None:
            continue
        we = ws + timedelta(days=6)
        await conn.execute(
            """
            INSERT INTO public.argus_variant_calendar (variant_id, week_start, week_end)
            VALUES ($1, $2, $3)
            ON CONFLICT (variant_id) DO NOTHING;
            """,
            r["sh_var_id"],
            ws,
            we,
        )


async def ensure_variant_calendar_entry(
    conn: asyncpg.Connection,
    variant_id: int,
    week_start: date,
    week_end: Optional[date] = None,
    overwrite: bool = False,
) -> None:
    await ensure_stage2_tables(conn)
    end_dt = week_end or (week_start + timedelta(days=6))
    if overwrite:
        await conn.execute(
            """
            INSERT INTO public.argus_variant_calendar (variant_id, week_start, week_end, updated_at)
            VALUES ($1, $2, $3, NOW())
            ON CONFLICT (variant_id) DO UPDATE SET
                week_start = EXCLUDED.week_start,
                week_end = EXCLUDED.week_end,
                updated_at = NOW();
            """,
            variant_id,
            week_start,
            end_dt,
        )
    else:
        await conn.execute(
            """
            INSERT INTO public.argus_variant_calendar (variant_id, week_start, week_end)
            VALUES ($1, $2, $3)
            ON CONFLICT (variant_id) DO NOTHING;
            """,
            variant_id,
            week_start,
            end_dt,
        )


async def get_variant_week_start(
    conn: asyncpg.Connection,
    variant_id: int,
) -> Optional[date]:
    row = await conn.fetchrow(
        "SELECT week_start FROM public.argus_variant_calendar WHERE variant_id = $1;",
        variant_id,
    )
    if row and row["week_start"]:
        return row["week_start"]
    var_row = await conn.fetchrow(
        "SELECT sh_var_name FROM public.nnz_schedule_variants WHERE sh_var_id = $1;",
        variant_id,
    )
    if var_row and var_row["sh_var_name"]:
        ws = parse_variant_week_start(var_row["sh_var_name"])
        if ws is not None:
            await ensure_variant_calendar_entry(conn, variant_id, ws, overwrite=False)
            return ws
    return None


async def resolve_lesson_date(
    conn: asyncpg.Connection,
    sh_var_id: Optional[int],
    day_of_week: Optional[int],
) -> Optional[date]:
    if not sh_var_id or not day_of_week or not (1 <= int(day_of_week) <= 7):
        return None
    ws = await get_variant_week_start(conn, int(sh_var_id))
    if ws is None:
        return None
    return ws + timedelta(days=int(day_of_week) - 1)


async def list_variants_with_calendar(conn: asyncpg.Connection) -> List[Dict[str, Any]]:
    await sync_variant_calendar(conn)
    rows = await conn.fetch(
        """
        SELECT
            nsv.sh_var_id,
            nsv.sh_var_name,
            nsv.s_year_id,
            avc.week_start,
            avc.week_end,
            avc.updated_at,
            (SELECT COUNT(*) FROM public.nnz_schedule ns WHERE ns.sh_var_id = nsv.sh_var_id) AS lessons_count
        FROM public.nnz_schedule_variants nsv
        LEFT JOIN public.argus_variant_calendar avc ON avc.variant_id = nsv.sh_var_id
        ORDER BY avc.week_start DESC NULLS LAST, nsv.sh_var_id DESC;
        """
    )
    res: List[Dict[str, Any]] = []
    for r in rows:
        res.append({
            "sh_var_id": r["sh_var_id"],
            "sh_var_name": r["sh_var_name"],
            "s_year_id": r["s_year_id"],
            "week_start": r["week_start"].isoformat() if r["week_start"] else None,
            "week_end": r["week_end"].isoformat() if r["week_end"] else None,
            "updated_at": iso_timestamp(r["updated_at"]) or None,
            "lessons_count": int(r["lessons_count"] or 0),
        })
    return res


async def detect_slot_conflicts(
    conn: asyncpg.Connection,
    *,
    sh_var_id: int,
    day_of_week: int,
    period_lid: int,
    gid: Optional[int] = None,
    teacher_mids: Optional[List[int]] = None,
    room_ids: Optional[List[int]] = None,
    exclude_sheid: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Детектор конфликтов по дате/варианту, дню недели и номеру пары:
      1) пересечение по аудитории;
      2) пересечение по преподавателю;
      3) пересечение по учебной группе.
    """
    t_mids = [int(x) for x in (teacher_mids or []) if x is not None]
    r_ids = [int(x) for x in (room_ids or []) if x is not None]

    # Определяем номер пары (1..4), чтобы отлавливать пересечения даже при разных periods.lid за тот же слот
    target_period_row = await conn.fetchrow(
        "SELECT lid, short_time, name FROM public.periods WHERE lid = $1;",
        period_lid,
    )
    target_pair_num = (
        extract_pair_number(target_period_row["short_time"])
        or extract_pair_number(target_period_row["name"])
        if target_period_row
        else None
    )

    candidate_rows = await conn.fetch(
        """
        SELECT
            ns.sheid,
            ns.period,
            ns.gid,
            ns.cid,
            ns.teacher_mid,
            ns.rid,
            pr.short_time,
            pr.name AS period_name,
            COALESCE(c.alias, c.title, 'Занятие') AS course_name,
            COALESCE(g.name, 'Группа') AS group_name
        FROM public.nnz_schedule ns
        LEFT JOIN public.periods pr ON pr.lid = ns.period
        LEFT JOIN public.courses c ON c.cid = ns.cid
        LEFT JOIN public.groupname g ON g.gid = ns.gid
        WHERE ns.sh_var_id = $1
          AND ns.day_of_week = $2
          AND ($3::integer IS NULL OR ns.sheid != $3);
        """,
        sh_var_id,
        day_of_week,
        exclude_sheid,
    )

    same_slot_rows = []
    for row in candidate_rows:
        row_pair_num = extract_pair_number(row["short_time"]) or extract_pair_number(row["period_name"])
        if row["period"] == period_lid or (target_pair_num and row_pair_num == target_pair_num):
            same_slot_rows.append(row)

    if not same_slot_rows:
        return []

    # Загрузим имена конфликтующих преподавателей и аудиторий только при наличии кандидатов
    rooms_map: Dict[int, str] = {}
    teachers_map: Dict[int, str] = {}
    if r_ids:
        for rr in await conn.fetch("SELECT rid, COALESCE(short_name, name) AS rname FROM public.rooms WHERE rid = ANY($1::int[]);", r_ids):
            rooms_map[rr["rid"]] = rr["rname"]
    if t_mids:
        for tr in await conn.fetch(
            "SELECT mid, TRIM(CONCAT_WS(' ', lastname, firstname, patronymic)) AS tname FROM public.people WHERE mid = ANY($1::int[]);",
            t_mids,
        ):
            teachers_map[tr["mid"]] = tr["tname"]

    conflicts: List[Dict[str, Any]] = []
    seen_keys = set()

    for row in same_slot_rows:
        row_teachers = set(row["teacher_mid"] or [])
        row_rooms = set(row["rid"] or [])

        # 1. Конфликт по аудитории
        if r_ids and row_rooms:
            overlap_rooms = sorted(set(r_ids) & row_rooms)
            if overlap_rooms:
                key = ("room", row["sheid"], tuple(overlap_rooms))
                if key not in seen_keys:
                    seen_keys.add(key)
                    room_names = ", ".join(rooms_map.get(rid, f"#{rid}") for rid in overlap_rooms)
                    conflicts.append({
                        "conflict_type": "room",
                        "severity": "warning",
                        "sheid": row["sheid"],
                        "course_name": row["course_name"],
                        "group_name": row["group_name"],
                        "room_name": room_names,
                        "message": f"Занята аудитория {room_names}: «{row['course_name']}» (гр. {row['group_name']})",
                    })

        # 2. Конфликт по преподавателю
        if t_mids and row_teachers:
            overlap_teachers = sorted(set(t_mids) & row_teachers)
            if overlap_teachers:
                key = ("teacher", row["sheid"], tuple(overlap_teachers))
                if key not in seen_keys:
                    seen_keys.add(key)
                    t_names = ", ".join(teachers_map.get(mid, f"#{mid}") for mid in overlap_teachers)
                    conflicts.append({
                        "conflict_type": "teacher",
                        "severity": "warning",
                        "sheid": row["sheid"],
                        "course_name": row["course_name"],
                        "group_name": row["group_name"],
                        "teacher_name": t_names,
                        "message": f"Преподаватель {t_names} уже ведёт пару «{row['course_name']}» (гр. {row['group_name']})",
                    })

        # 3. Конфликт по учебной группе
        if gid is not None and row["gid"] == gid:
            key = ("group", row["sheid"], gid)
            if key not in seen_keys:
                seen_keys.add(key)
                conflicts.append({
                    "conflict_type": "group",
                    "severity": "warning",
                    "sheid": row["sheid"],
                    "course_name": row["course_name"],
                    "group_name": row["group_name"],
                    "message": f"У группы {row['group_name']} в этот слот уже стоит «{row['course_name']}»",
                })

    return conflicts


async def record_operational_alert_if_today(
    conn: asyncpg.Connection,
    *,
    sheid: Optional[int],
    change_type: str,
    title: str,
    event_date: Optional[date] = None,
    sh_var_id: Optional[int] = None,
    day_of_week: Optional[int] = None,
    actor_username: str = "",
    details: Optional[Dict[str, Any]] = None,
) -> bool:
    """
    Фиксирует плашку оперативной замены/переноса в public.argus_operational_alerts,
    если изменение относится к текущему календарному дню.
    """
    today = local_today()
    resolved_date = event_date or await resolve_lesson_date(conn, sh_var_id, day_of_week)
    if resolved_date != today:
        return False

    await ensure_stage2_tables(conn)
    await conn.execute(
        """
        INSERT INTO public.argus_operational_alerts (
            sheid, event_date, change_type, title, details_json, actor_username
        ) VALUES ($1, $2, $3, $4, $5::jsonb, $6);
        """,
        sheid,
        resolved_date,
        change_type[:64],
        title[:255],
        json.dumps(details or {}, ensure_ascii=False, default=str),
        (actor_username or "")[:100],
    )
    return True


async def get_today_operational_alerts(
    conn: asyncpg.Connection,
    target_date: Optional[date] = None,
) -> List[Dict[str, Any]]:
    await ensure_stage2_tables(conn)
    d = target_date or local_today()
    rows = await conn.fetch(
        """
        SELECT id, sheid, event_date, change_type, title, details_json, actor_username, created_at
        FROM public.argus_operational_alerts
        WHERE event_date = $1
        ORDER BY created_at DESC, id DESC
        LIMIT 12;
        """,
        d,
    )
    alerts: List[Dict[str, Any]] = []
    for r in rows:
        det = r["details_json"]
        if isinstance(det, str):
            try:
                det = json.loads(det)
            except Exception:
                det = {}
        alerts.append({
            "id": r["id"],
            "sheid": r["sheid"],
            "event_date": r["event_date"].strftime("%d.%m.%Y"),
            "change_type": r["change_type"],
            "title": r["title"],
            "details": det if isinstance(det, dict) else {},
            "actor_username": r["actor_username"],
            "created_at": format_local_timestamp(r["created_at"], "%H:%M"),
        })
    return alerts
