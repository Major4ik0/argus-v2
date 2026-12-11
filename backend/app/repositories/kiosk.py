# -*- coding: utf-8 -*-
import math
from datetime import datetime, timedelta, date as dt_date
from typing import List, Dict, Any, Optional, Tuple
import asyncpg

from ..core.time_format import iso_timestamp, local_today, local_day_start
from ..core.calendar_utils import (
    format_period_time,
    extract_pair_number,
    get_academic_year_info,
    get_academic_week_base_monday,
    parse_variant_week_start,
    resolve_faculty,
)
from ..core.sql_utils import MILITARY_RANK_SHORT_EXPR, MILITARY_RANK_TITLE_EXPR
from ..services.schedule_meta_service import (
    ensure_variant_calendar_entry,
    get_today_operational_alerts,
    get_variant_week_start,
)


class KioskRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    async def get_settings(self) -> Dict[str, Any]:
        """Получить текущие настройки терминала и камеры."""
        sql = "SELECT key, value FROM public.kiosk_settings;"
        rows = await self.conn.fetch(sql)
        settings: Dict[str, Any] = {
            "camera_source": "0",
            "camera_similarity_threshold": 0.45,
            "recognition_threshold": 0.45,
            "similarity_threshold": 0.45,
            "carousel_interval": 6,
            "carousel_active": True,
            "start_day_mode": "monday",
            "font_scale": "normal",
            "font_scale_display": "normal",
            "font_scale_schedule": "normal",
            "idle_timeout": 6,
            "person_timeout": 20,
            "is_active": True,
            "active": True,
            "camera_mirror": True,
            "camera_flip": True,
            "ticker_text": "",
            "ticker_active": False,
            "night_mode_enabled": False,
            "night_mode_start": "21:00",
            "night_mode_end": "07:30",
        }
        for r in rows:
            k = r["key"]
            v = r["value"]
            if v is None:
                continue
            if k in ("camera_source", "start_day_mode", "font_scale", "font_scale_display", "font_scale_schedule", "ticker_text", "night_mode_start", "night_mode_end"):
                settings[k] = v
            elif k in ("camera_similarity_threshold", "recognition_threshold", "similarity_threshold"):
                try:
                    settings[k] = float(v)
                except ValueError:
                    pass
            elif k in ("carousel_interval", "idle_timeout", "person_timeout"):
                try:
                    settings[k] = int(v)
                except ValueError:
                    pass
            elif k in ("is_active", "active", "camera_mirror", "camera_flip", "carousel_active", "ticker_active", "night_mode_enabled"):
                settings[k] = str(v).lower() in ("true", "1", "yes")

        # Синхронизация взаимных алиасов
        if "camera_similarity_threshold" not in settings or settings["camera_similarity_threshold"] is None:
            settings["camera_similarity_threshold"] = settings.get("recognition_threshold", 0.45)
        settings["recognition_threshold"] = settings["camera_similarity_threshold"]
        settings["similarity_threshold"] = settings["camera_similarity_threshold"]

        if "camera_mirror" not in settings or settings["camera_mirror"] is None:
            settings["camera_mirror"] = settings.get("camera_flip", True)
        settings["camera_flip"] = settings["camera_mirror"]

        if "carousel_interval" not in settings or settings["carousel_interval"] is None:
            settings["carousel_interval"] = settings.get("idle_timeout", 6)
        settings["idle_timeout"] = settings["carousel_interval"]

        if not settings.get("font_scale_display"):
            settings["font_scale_display"] = settings.get("font_scale", "normal")
        if not settings.get("font_scale_schedule"):
            settings["font_scale_schedule"] = settings.get("font_scale", "normal")
        settings["font_scale"] = settings["font_scale_display"]
        return settings

    async def update_settings(self, new_settings: Dict[str, Any]) -> Dict[str, Any]:
        """Обновить настройки терминала."""
        for k, v in new_settings.items():
            if k == "active_schedule_variant_id" and (v is None or str(v).strip() in ("", "0", "none", "null")):
                await self.conn.execute("DELETE FROM public.kiosk_settings WHERE key = 'active_schedule_variant_id';")
            elif v is not None:
                val_str = str(v).lower() if isinstance(v, bool) else str(v)
                sql = """
                    INSERT INTO public.kiosk_settings (key, value)
                    VALUES ($1, $2)
                    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
                """
                await self.conn.execute(sql, k, val_str)
        return await self.get_settings()

    async def save_biometrics(
        self,
        teacher_id: int,
        photo_path: str,
        embedding_bytes: bytes,
        photo_data: Optional[bytes] = None,
    ) -> bool:
        """Сохранить или обновить биометрический профиль преподавателя."""
        sql = """
            INSERT INTO public.teacher_biometrics (teacher_id, photo_path, embedding, photo_data, updated_at)
            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
            ON CONFLICT (teacher_id) DO UPDATE 
            SET photo_path = EXCLUDED.photo_path,
                embedding = EXCLUDED.embedding,
                photo_data = COALESCE(EXCLUDED.photo_data, public.teacher_biometrics.photo_data),
                updated_at = CURRENT_TIMESTAMP;
        """
        await self.conn.execute(sql, teacher_id, photo_path, embedding_bytes, photo_data)
        return True

    async def delete_biometrics(self, teacher_id: int) -> bool:
        """Удалить биометрический профиль преподавателя."""
        sql = "DELETE FROM public.teacher_biometrics WHERE teacher_id = $1;"
        result = await self.conn.execute(sql, teacher_id)
        return "DELETE 1" in result

    async def get_all_embeddings(self) -> List[Dict[str, Any]]:
        """Получить все сохраненные эмбеддинги для сопоставления в памяти."""
        sql = """
            SELECT 
                tb.teacher_id,
                tb.embedding,
                tb.photo_path,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name
            FROM public.teacher_biometrics tb
            JOIN public.people p ON p.mid = tb.teacher_id;
        """
        rows = await self.conn.fetch(sql)
        return [dict(r) for r in rows]

    async def get_teacher_biometrics_status(self) -> List[Dict[str, Any]]:
        """Список всех преподавателей со статусом биометрии и количеством визитов."""
        sql = f"""
            WITH visits AS (
                SELECT 
                    teacher_id,
                    COUNT(*) FILTER (WHERE recognized_at >= $1::timestamptz)::int AS visits_today,
                    COUNT(*) FILTER (WHERE recognized_at >= $2::timestamptz)::int AS visits_week,
                    COUNT(*)::int AS visits_total,
                    MAX(recognized_at) AS last_visit
                FROM public.kiosk_recognition_logs
                GROUP BY teacher_id
            ),
            photos_summary AS (
                SELECT 
                    teacher_id,
                    COUNT(*)::int AS photos_count,
                    MAX(CASE WHEN is_primary THEN file_path ELSE NULL END) AS primary_path,
                    MAX(file_path) AS any_path,
                    MAX(created_at) AS latest_created_at
                FROM public.teacher_photos
                GROUP BY teacher_id
            )
            SELECT DISTINCT
                p.mid AS teacher_id,
                p.lastname,
                p.firstname,
                p.patronymic,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name,
                {MILITARY_RANK_TITLE_EXPR} AS military_rank,
                {MILITARY_RANK_SHORT_EXPR} AS military_rank_short,
                cp.cid AS cathedra_id,
                COALESCE(c.cathedra, pm.name_pmk, 'Кафедра') AS cathedra_name,
                COALESCE(ps.photos_count, CASE WHEN tb.embedding IS NOT NULL THEN 1 ELSE 0 END)::int AS photos_count,
                (COALESCE(ps.photos_count, 0) > 0 OR tb.embedding IS NOT NULL) AS has_photo,
                COALESCE(ps.primary_path, ps.any_path, tb.photo_path) AS photo_path,
                COALESCE(ps.latest_created_at, tb.updated_at) AS updated_at,
                COALESCE(v.visits_today, 0)::int AS visits_today,
                COALESCE(v.visits_week, 0)::int AS visits_week,
                COALESCE(v.visits_total, 0)::int AS visits_total,
                v.last_visit
            FROM public.people p
            JOIN public.cathedra_personnel cp ON p.mid = cp.mid
            LEFT JOIN public.military_rank mr ON mr.id_mil_rank = cp.military_rank
            LEFT JOIN public.cathedras c ON cp.cid = c.idcathedra
            LEFT JOIN public.pmk pm ON cp.id_pmk = pm.id_pmk
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id
            LEFT JOIN photos_summary ps ON p.mid = ps.teacher_id
            LEFT JOIN visits v ON v.teacher_id = p.mid
            WHERE cp.id_pmk IN (1, 2)
            ORDER BY has_photo DESC, p.lastname, p.firstname;
        """
        today = local_today()
        rows = await self.conn.fetch(sql, local_day_start(today), local_day_start(today - timedelta(days=7)))
        items = []
        for r in rows:
            p_url = f"/api/v1/kiosk/photos/{r['teacher_id']}" if r["has_photo"] else None
            items.append({
                "teacher_id": r["teacher_id"],
                "full_name": r["full_name"],
                "lastname": r["lastname"],
                "firstname": r["firstname"],
                "patronymic": r["patronymic"],
                "cathedra_id": r["cathedra_id"],
                "cathedra_name": r["cathedra_name"],
                "degree_short": r["military_rank"],
                "military_rank": r["military_rank"],
                "military_rank_short": r["military_rank_short"],
                "rank": r["military_rank"],
                "has_photo": bool(r["has_photo"]),
                "photos_count": int(r["photos_count"]),
                "photo_url": p_url,
                "updated_at": iso_timestamp(r["updated_at"]) or None,
                "visits_today": r["visits_today"],
                "visits_week": r["visits_week"],
                "visits_total": r["visits_total"],
                "last_visit": iso_timestamp(r["last_visit"]) or None,
            })
        return items

    async def get_biometric_photo_path(self, teacher_id: int) -> Optional[str]:
        """Получить путь к файлу фотографии преподавателя."""
        sql = """
            SELECT COALESCE(
                (SELECT file_path FROM public.teacher_photos WHERE teacher_id = $1 AND is_primary = TRUE LIMIT 1),
                (SELECT file_path FROM public.teacher_photos WHERE teacher_id = $1 ORDER BY created_at DESC LIMIT 1),
                (SELECT photo_path FROM public.teacher_biometrics WHERE teacher_id = $1)
            );
        """
        return await self.conn.fetchval(sql, teacher_id)

    async def log_recognition(self, teacher_id: int, confidence: float) -> int:
        """Записать событие распознавания преподавателя в лог."""
        sql = """
            INSERT INTO public.kiosk_recognition_logs (teacher_id, confidence, recognized_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
            RETURNING id;
        """
        return await self.conn.fetchval(sql, teacher_id, confidence)

    async def get_stats(self) -> Dict[str, Any]:
        """Сводная аналитика работы табло и статистика подходов преподавателей."""
        # 1. Счетчики
        sql_counts = """
            SELECT 
                COUNT(*) FILTER (WHERE recognized_at >= $1::timestamptz)::int AS today_count,
                COUNT(*) FILTER (WHERE recognized_at >= $2::timestamptz)::int AS week_count,
                COUNT(*)::int AS total_count,
                COUNT(DISTINCT teacher_id) FILTER (WHERE recognized_at >= $1::timestamptz)::int AS active_today
            FROM public.kiosk_recognition_logs;
        """
        today = local_today()
        c_row = await self.conn.fetchrow(sql_counts, local_day_start(today), local_day_start(today - timedelta(days=7)))
        today_count = c_row["today_count"] if c_row else 0
        week_count = c_row["week_count"] if c_row else 0
        total_count = c_row["total_count"] if c_row else 0
        active_today = c_row["active_today"] if c_row else 0

        # 2. Топ преподавателей по подходам
        sql_top = """
            SELECT 
                krl.teacher_id,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name,
                COALESCE(c.cathedra, pm.name_pmk, 'Кафедра') AS cathedra_name,
                COUNT(*)::int AS visit_count,
                MAX(krl.recognized_at) AS last_visit,
                (tb.embedding IS NOT NULL) AS has_photo
            FROM public.kiosk_recognition_logs krl
            JOIN public.people p ON p.mid = krl.teacher_id
            LEFT JOIN public.cathedra_personnel cp ON p.mid = cp.mid
            LEFT JOIN public.cathedras c ON cp.cid = c.idcathedra
            LEFT JOIN public.pmk pm ON cp.id_pmk = pm.id_pmk
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id
            GROUP BY krl.teacher_id, p.lastname, p.firstname, p.patronymic, c.cathedra, pm.name_pmk, tb.embedding
            ORDER BY visit_count DESC
            LIMIT 10;
        """
        top_rows = await self.conn.fetch(sql_top)
        top_teachers = [
            {
                "teacher_id": r["teacher_id"],
                "full_name": r["full_name"],
                "cathedra_name": r["cathedra_name"],
                "visit_count": r["visit_count"],
                "photo_url": f"/api/v1/kiosk/photos/{r['teacher_id']}" if r["has_photo"] else None,
                "last_visit": iso_timestamp(r["last_visit"]) or None,
            }
            for r in top_rows
        ]

        # 3. Последние 50 записей в логе
        sql_recent = """
            SELECT 
                krl.id,
                krl.teacher_id,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS teacher_name,
                krl.confidence,
                krl.recognized_at,
                (tb.embedding IS NOT NULL) AS has_photo
            FROM public.kiosk_recognition_logs krl
            JOIN public.people p ON p.mid = krl.teacher_id
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id
            ORDER BY krl.recognized_at DESC
            LIMIT 50;
        """
        recent_rows = await self.conn.fetch(sql_recent)
        recent_logs = [
            {
                "id": r["id"],
                "teacher_id": r["teacher_id"],
                "teacher_name": r["teacher_name"],
                "photo_url": f"/api/v1/kiosk/photos/{r['teacher_id']}" if r["has_photo"] else None,
                "confidence": round(float(r["confidence"]), 3),
                "recognized_at": iso_timestamp(r["recognized_at"]),
            }
            for r in recent_rows
        ]

        # 4. Процент охвата кафедры биометрией
        cov_row = await self.conn.fetchrow("""
            SELECT 
                COUNT(DISTINCT p.mid)::int AS total_teachers,
                COUNT(DISTINCT tb.teacher_id)::int AS teachers_with_photo
            FROM public.people p
            JOIN public.cathedra_personnel cp ON p.mid = cp.mid
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id AND tb.embedding IS NOT NULL
            WHERE cp.id_pmk IN (1, 2);
        """)
        total_teachers = cov_row["total_teachers"] if cov_row and cov_row["total_teachers"] else 1
        teachers_with_photo = cov_row["teachers_with_photo"] if cov_row else 0
        coverage_pct = round((teachers_with_photo / max(1, total_teachers)) * 100, 1)

        most_active_teacher = top_teachers[0]["full_name"] if top_teachers else None

        return {
            "total_today": today_count,
            "total_week": week_count,
            "total_all_time": total_count,
            "active_teachers_today": active_today,
            "biometrics_coverage_pct": coverage_pct,
            "most_active_teacher": most_active_teacher,
            "top_teachers": top_teachers,
            "recent_logs": recent_logs,
        }

    async def _get_kiosk_display_context(self) -> Dict[str, Any]:
        """
        Определяет окно дат для Табло/Киоска (7 дней по start_day_mode: 'today' или 'monday')
        и явный вариант расписания, если он закреплен в настройках.
        """
        today = local_today()
        monday = today - timedelta(days=today.isoweekday() - 1)
        start_day_mode = "monday"
        explicit_var_id: Optional[int] = None

        try:
            rows = await self.conn.fetch(
                "SELECT key, value FROM public.kiosk_settings WHERE key IN ('active_schedule_variant_id', 'start_day_mode');"
            )
            for r in rows:
                if r["key"] == "start_day_mode" and r["value"] in ("today", "monday"):
                    start_day_mode = r["value"]
                elif r["key"] == "active_schedule_variant_id" and r["value"] and str(r["value"]).isdigit():
                    v_id = int(r["value"])
                    if v_id > 0:
                        explicit_var_id = v_id
        except Exception:
            pass

        if explicit_var_id:
            v_row = await self.conn.fetchrow(
                "SELECT sh_var_id, s_year_id, sh_var_name FROM public.nnz_schedule_variants WHERE sh_var_id = $1;",
                explicit_var_id,
            )
            if v_row:
                parsed_mon = (
                    await get_variant_week_start(self.conn, v_row["sh_var_id"])
                    or parse_variant_week_start(v_row["sh_var_name"])
                    or monday
                )
                return {
                    "explicit_sh_var_id": v_row["sh_var_id"],
                    "sh_var_name": v_row["sh_var_name"],
                    "window_start": parsed_mon,
                    "window_end": parsed_mon + timedelta(days=6),
                    "monday": parsed_mon,
                    "start_day_mode": start_day_mode,
                }

        if start_day_mode == "today":
            window_start = today
            window_end = today + timedelta(days=6)
        else:
            window_start = monday
            window_end = monday + timedelta(days=6)

        acad_start_year = today.year if today.month >= 9 else today.year - 1
        acad_base_monday = get_academic_week_base_monday(acad_start_year)

        current_week_var_name: Optional[str] = None
        try:
            current_week_var_name = await self.conn.fetchval(
                """
                WITH schedule_variants AS (
                    SELECT
                        nsv.sh_var_id,
                        nsv.sh_var_name,
                        COALESCE(
                            avc.week_start,
                            CASE
                                WHEN nsv.sh_var_name ~ '\\(\\d{2}\\.\\d{2}\\.\\d{4}' THEN
                                    DATE_TRUNC('week', TO_DATE(substring(nsv.sh_var_name from '\\((\\d{2}\\.\\d{2}\\.\\d{4})'), 'DD.MM.YYYY'))::date
                                WHEN nsv.sh_var_name ~* 'расписания\\s+(\\d+)\\s+недел' AND nsv.sh_var_name ~ '(\\d{4})\\s*[-/]\\s*\\d{4}' THEN
                                    (DATE_TRUNC('week', MAKE_DATE(CAST(substring(nsv.sh_var_name from '(\\d{4})\\s*[-/]\\s*\\d{4}') AS INTEGER), 9, 1))::date
                                     + (CAST(substring(nsv.sh_var_name from '(?i)расписания\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                                WHEN nsv.sh_var_name ~* 'расписания\\s+(\\d+)\\s+недел' THEN
                                    ($1::date + (CAST(substring(nsv.sh_var_name from '(?i)расписания\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                                WHEN nsv.sh_var_name ~* 'недел[яи]\\s+(\\d+)' THEN
                                    ($1::date + (CAST(substring(nsv.sh_var_name from '(?i)недел[яи]\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                                ELSE NULL
                            END
                        ) AS week_start_date
                    FROM public.nnz_schedule_variants nsv
                    LEFT JOIN public.argus_variant_calendar avc ON avc.variant_id = nsv.sh_var_id
                    WHERE nsv.sh_var_name IS NOT NULL OR avc.variant_id IS NOT NULL
                )
                SELECT sh_var_name
                FROM schedule_variants
                WHERE week_start_date = DATE_TRUNC('week', $2::date)::date
                ORDER BY (sh_var_name ~ '\\(\\d{2}\\.\\d{2}\\.\\d{4}') DESC, sh_var_id ASC
                LIMIT 1;
                """,
                acad_base_monday,
                window_start,
            )
        except Exception:
            current_week_var_name = None

        return {
            "explicit_sh_var_id": None,
            "has_current_week_variant": bool(current_week_var_name),
            "sh_var_name": current_week_var_name or f"Неделя ({window_start.strftime('%d.%m.%Y')} - {window_end.strftime('%d.%m.%Y')})",
            "window_start": window_start,
            "window_end": window_end,
            "monday": monday,
            "acad_base_monday": acad_base_monday,
            "start_day_mode": start_day_mode,
        }

    async def _fetch_kiosk_schedule_rows(
        self,
        ctx: Dict[str, Any],
        teacher_id: Optional[int] = None,
    ) -> Tuple[List[asyncpg.Record], str, bool]:
        """
        Единая выборка занятий для Киоска и Табло из public.nnz_schedule.
        Возвращает (rows, week_name, is_fallback).
        """
        teacher_filter = "AND $2 = ANY(ns.teacher_mid)" if teacher_id is not None else ""

        def _build_agg_select(where_sql: str) -> str:
            return f"""
                SELECT 
                    MIN(ns.sheid) AS sheid,
                    ns.day_of_week,
                    ns.period,
                    ns.teacher_mid,
                    c.title AS course_title,
                    c.alias AS course_alias,
                    et.alias AS lesson_type,
                    COALESCE(MIN(ns.lesson_num), 1) AS lesson_num,
                    string_agg(DISTINCT gn.name, ', ' ORDER BY gn.name) AS group_name,
                    array_agg(DISTINCT gn.name ORDER BY gn.name) AS all_groups,
                    count(DISTINCT gn.gid) AS groups_count,
                    rm.short_name AS room_name,
                    COALESCE(f."shortName", f.faculty, '') AS faculty_short,
                    COALESCE(fc.color, f.color, '') AS db_faculty_color,
                    MAX(sv.week_start_date) AS week_start_date,
                    MAX(sv.sh_var_name) AS sh_var_name
                FROM schedule_variants sv
                JOIN public.nnz_schedule ns ON ns.sh_var_id = sv.sh_var_id
                LEFT JOIN public.courses c ON ns.cid = c.cid
                LEFT JOIN public.eventtools et ON ns.pair_type_id = et.typeid
                LEFT JOIN public.groupname gn ON ns.gid = gn.gid
                LEFT JOIN public.fuculty f ON gn.idfaculty = f.idfaculty
                LEFT JOIN public.faculty_colors fc ON f.idfaculty = fc.idfaculty
                LEFT JOIN public.rooms rm ON rm.rid = ns.rid[1]
                {where_sql}
                GROUP BY 
                    ns.day_of_week, 
                    ns.period, 
                    ns.teacher_mid, 
                    c.title, 
                    c.alias, 
                    et.alias, 
                    rm.short_name, 
                    f."shortName", 
                    f.faculty, 
                    fc.color, 
                    f.color
                ORDER BY ns.day_of_week ASC, ns.period ASC;
            """

        cte_sql = """
            WITH schedule_variants AS (
                SELECT 
                    nsv.sh_var_id, 
                    nsv.sh_var_name, 
                    nsv.s_year_id,
                    COALESCE(
                        avc.week_start,
                        CASE 
                            WHEN nsv.sh_var_name ~ '\\(\\d{2}\\.\\d{2}\\.\\d{4}' THEN
                                DATE_TRUNC('week', TO_DATE(substring(nsv.sh_var_name from '\\((\\d{2}\\.\\d{2}\\.\\d{4})'), 'DD.MM.YYYY'))::date
                            WHEN nsv.sh_var_name ~* 'расписания\\s+(\\d+)\\s+недел' AND nsv.sh_var_name ~ '(\\d{4})\\s*[-/]\\s*\\d{4}' THEN
                                (DATE_TRUNC('week', MAKE_DATE(CAST(substring(nsv.sh_var_name from '(\\d{4})\\s*[-/]\\s*\\d{4}') AS INTEGER), 9, 1))::date
                                 + (CAST(substring(nsv.sh_var_name from '(?i)расписания\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                            WHEN nsv.sh_var_name ~* 'расписания\\s+(\\d+)\\s+недел' THEN
                                ($1::date + (CAST(substring(nsv.sh_var_name from '(?i)расписания\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                            WHEN nsv.sh_var_name ~* 'недел[яи]\\s+(\\d+)' THEN
                                ($1::date + (CAST(substring(nsv.sh_var_name from '(?i)недел[яи]\\s+(\\d+)') AS INTEGER) - 1) * INTERVAL '1 week')::date
                            ELSE NULL
                        END
                    ) AS week_start_date
                FROM public.nnz_schedule_variants nsv
                LEFT JOIN public.argus_variant_calendar avc ON avc.variant_id = nsv.sh_var_id
                WHERE nsv.sh_var_name IS NOT NULL OR avc.variant_id IS NOT NULL
            )
        """

        if ctx.get("explicit_sh_var_id"):
            sql = cte_sql + _build_agg_select(
                f"WHERE sv.sh_var_id = $2 AND ns.day_of_week BETWEEN 1 AND 7 {'AND $3 = ANY(ns.teacher_mid)' if teacher_id is not None else ''}"
            )
            acad_base = get_academic_week_base_monday(
                local_today().year if local_today().month >= 9 else local_today().year - 1
            )
            params: List[Any] = [acad_base, ctx["explicit_sh_var_id"]]
            if teacher_id is not None:
                params.append(teacher_id)
            rows = await self.conn.fetch(sql, *params)
            return rows, ctx["sh_var_name"], False

        # Авто-режим: выборка всех занятий, даты которых попадают в 7-дневное окно табло
        where_window = f"""
            WHERE sv.week_start_date IS NOT NULL
              AND ns.day_of_week BETWEEN 1 AND 7
              AND (sv.week_start_date + (ns.day_of_week - 1) * INTERVAL '1 day')::date
                  BETWEEN $2::date AND $3::date
              {'AND $4 = ANY(ns.teacher_mid)' if teacher_id is not None else ''}
        """
        params_win: List[Any] = [ctx["acad_base_monday"], ctx["window_start"], ctx["window_end"]]
        if teacher_id is not None:
            params_win.append(teacher_id)

        rows = await self.conn.fetch(cte_sql + _build_agg_select(where_window), *params_win)
        if rows:
            # Определяем человекочитаемое имя недели, если найден вариант для понедельника
            var_name = await self.conn.fetchval(
                f"""
                {cte_sql}
                SELECT sh_var_name FROM schedule_variants
                WHERE week_start_date = DATE_TRUNC('week', $2::date)::date
                ORDER BY (sh_var_name ~ '\\(\\d{{2}}\\.\\d{{2}}\\.\\d{{4}}') DESC, sh_var_id ASC
                LIMIT 1;
                """,
                ctx["acad_base_monday"],
                ctx["window_start"],
            )
            return rows, (var_name or ctx["sh_var_name"]), False

        # Fallback: если в текущем 7-дневном окне нет вообще никаких пар, проверяем есть ли пары в БД в целом
        # (только для общего табло; для личного расписания при наличии пар у других преподавателей на текущей неделе не подменяем!)
        has_any_in_window = await self.conn.fetchval(
            f"""
            {cte_sql}
            SELECT 1 FROM schedule_variants sv
            JOIN public.nnz_schedule ns ON ns.sh_var_id = sv.sh_var_id
            WHERE sv.week_start_date IS NOT NULL
              AND ns.day_of_week BETWEEN 1 AND 7
              AND (sv.week_start_date + (ns.day_of_week - 1) * INTERVAL '1 day')::date
                  BETWEEN $2::date AND $3::date
            LIMIT 1;
            """,
            ctx["acad_base_monday"],
            ctx["window_start"],
            ctx["window_end"],
        )
        if has_any_in_window and teacher_id is not None:
            return [], ctx["sh_var_name"], False

        # В авторежиме: если календарная текущая неделя (например, Неделя 14) существует в БД,
        # не откатываем заголовок табло назад в прошлую неделю (Неделя 13) даже если пар пока 0.
        if ctx.get("has_current_week_variant"):
            return [], ctx["sh_var_name"], False

        # Если для текущей даты вообще нет варианта недели — показываем последний активный вариант с парами
        latest_var = await self.conn.fetchrow("""
            SELECT ns.sh_var_id, nsv.sh_var_name, MAX(ns.sheid) AS max_sheid
            FROM public.nnz_schedule ns
            JOIN public.nnz_schedule_variants nsv ON ns.sh_var_id = nsv.sh_var_id
            GROUP BY ns.sh_var_id, nsv.sh_var_name
            ORDER BY max_sheid DESC
            LIMIT 1;
        """)
        if latest_var:
            fb_where = f"WHERE sv.sh_var_id = $2 AND ns.day_of_week BETWEEN 1 AND 7 {'AND $3 = ANY(ns.teacher_mid)' if teacher_id is not None else ''}"
            fb_params: List[Any] = [ctx["acad_base_monday"], latest_var["sh_var_id"]]
            if teacher_id is not None:
                fb_params.append(teacher_id)
            fb_rows = await self.conn.fetch(cte_sql + _build_agg_select(fb_where), *fb_params)
            return fb_rows, latest_var["sh_var_name"], True

        return [], ctx["sh_var_name"], False

    async def _get_periods_map(self) -> Dict[Any, Dict[str, Any]]:
        """Загрузка всех периодов из public.periods и отображение на порядковые пары 1-4."""
        sql = """
            SELECT lid, name, short_time, starttime, stoptime 
            FROM public.periods 
            ORDER BY starttime ASC, lid ASC;
        """
        p_rows = await self.conn.fetch(sql)
        periods_map = {}
        for pr in p_rows:
            p_num = extract_pair_number(pr["short_time"])
            if not p_num and pr.get("name"):
                name_str = str(pr["name"])
                if "1-2" in name_str:
                    p_num = 1
                elif "3-4" in name_str:
                    p_num = 2
                elif "5-6" in name_str:
                    p_num = 3
                elif "7-8" in name_str:
                    p_num = 4
            if not p_num:
                p_num = 1
            time_range = format_period_time(pr["starttime"], pr["stoptime"])
            info = {
                "pair_number": p_num,
                "time_range": time_range or f"{p_num}-я пара",
            }
            periods_map[pr["lid"]] = info
            if p_num not in periods_map:
                periods_map[p_num] = info

        default_times = {
            1: "09:00 - 10:35",
            2: "10:45 - 12:20",
            3: "13:00 - 14:35",
            4: "14:45 - 16:20",
        }
        for n in range(1, 5):
            if n not in periods_map:
                periods_map[n] = {
                    "pair_number": n,
                    "time_range": default_times.get(n, f"{n}-я пара"),
                }
        return periods_map

    async def get_teacher_weekly_schedule(self, teacher_id: int) -> Dict[str, Any]:
        """Получить недельное расписание конкретного преподавателя (Пн-Вс, 1-4 пары)."""
        ctx = await self._get_kiosk_display_context()
        monday = ctx["monday"]

        # Получаем данные преподавателя
        t_row = await self.conn.fetchrow(f"""
            SELECT 
                p.mid AS teacher_id,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name,
                {MILITARY_RANK_TITLE_EXPR} AS military_rank,
                {MILITARY_RANK_SHORT_EXPR} AS military_rank_short,
                COALESCE(c.cathedra, pm.name_pmk, 'Кафедра') AS cathedra_name,
                (tb.embedding IS NOT NULL) AS has_photo
            FROM public.people p
            LEFT JOIN public.cathedra_personnel cp ON p.mid = cp.mid
            LEFT JOIN public.military_rank mr ON mr.id_mil_rank = cp.military_rank
            LEFT JOIN public.cathedras c ON cp.cid = c.idcathedra
            LEFT JOIN public.pmk pm ON cp.id_pmk = pm.id_pmk
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id
            WHERE p.mid = $1
            LIMIT 1;
        """, teacher_id)

        if not t_row:
            return {
                "success": False,
                "teacher_id": teacher_id,
                "teacher_name": f"Преподаватель #{teacher_id}",
                "week_name": ctx["sh_var_name"],
                "lessons": [],
                "total_lessons": 0,
            }

        # Получаем периоды звонков
        periods_map = await self._get_periods_map()

        # Получаем пары преподавателя из единого источника
        sched_rows, week_name, is_fallback = await self._fetch_kiosk_schedule_rows(ctx, teacher_id=teacher_id)
        operational_alerts = await get_today_operational_alerts(self.conn)
        alert_sheids = {a["sheid"] for a in operational_alerts if a.get("sheid")}

        day_names = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"]

        lessons_map: Dict[Tuple[int, int], Dict[str, Any]] = {}
        for r in sched_rows:
            dow = r["day_of_week"]
            if not (1 <= dow <= 7):
                continue
            p_meta = periods_map.get(r["period"]) or (
                {"pair_number": r["period"], "time_range": f"{r['period']}-я пара"}
                if isinstance(r["period"], int) and 1 <= r["period"] <= 4
                else {"pair_number": 1, "time_range": "09:00 - 10:35"}
            )
            p_num = p_meta["pair_number"]
            row_monday = r["week_start_date"] or monday
            day_date = (monday if is_fallback else row_monday) + timedelta(days=dow - 1)
            fac_name, fac_color = resolve_faculty(r["faculty_short"], r["db_faculty_color"])

            raw_groups = list(r["all_groups"]) if r["all_groups"] else ([r["group_name"]] if r["group_name"] else ["Группа"])
            clean_groups = []
            for g in raw_groups:
                if g:
                    for sub in str(g).split(','):
                        s = sub.strip()
                        if s and s not in clean_groups:
                            clean_groups.append(s)

            slot_key = (dow, p_num)
            if slot_key in lessons_map:
                existing = lessons_map[slot_key]
                for g in clean_groups:
                    if g not in existing["all_groups"]:
                        existing["all_groups"].append(g)
                existing["group_name"] = ", ".join(existing["all_groups"])
                existing["groups"] = existing["all_groups"]
                existing["groups_count"] = len(existing["all_groups"])
            else:
                lessons_map[slot_key] = {
                    "sheid": r["sheid"],
                    "day_of_week": dow,
                    "day_name": day_names[dow - 1],
                    "date_str": day_date.strftime("%d.%m.%Y"),
                    "pair_number": p_num,
                    "pair_name": f"{p_num * 2 - 1}-{p_num * 2}",
                    "time_str": p_meta["time_range"],
                    "course_title": r["course_title"] or r["course_alias"] or "Занятие",
                    "course_alias": r["course_alias"] or r["course_title"] or "Занятие",
                    "course_name": r["course_alias"] or r["course_title"] or "Занятие",
                    "lesson_type": r["lesson_type"] or "Пара",
                    "event_type": r["lesson_type"] or "Пара",
                    "event_type_alias": r["lesson_type"] or "Пара",
                    "lesson_num": r["lesson_num"] or 1,
                    "room_name": r["room_name"] or "--",
                    "all_rooms": [r["room_name"]] if r["room_name"] else [],
                    "group_name": ", ".join(clean_groups) if clean_groups else "Группа",
                    "all_groups": clean_groups if clean_groups else ["Группа"],
                    "groups": clean_groups if clean_groups else ["Группа"],
                    "groups_count": len(clean_groups),
                    "teacher_name": t_row["full_name"],
                    "faculty_name": fac_name,
                    "faculty_short_name": fac_name,
                    "faculty_color": fac_color,
                    "has_operational_change": (r["sheid"] in alert_sheids) and (day_date == local_today()),
                }
        lessons = list(lessons_map.values())

        return {
            "success": True,
            "teacher_id": teacher_id,
            "teacher_name": t_row["full_name"],
            "academic_degree": t_row["military_rank"],
            "military_rank": t_row["military_rank"],
            "military_rank_short": t_row["military_rank_short"],
            "rank": t_row["military_rank"],
            "cathedra_name": t_row["cathedra_name"],
            "photo_url": f"/api/v1/kiosk/photos/{teacher_id}" if t_row["has_photo"] else None,
            "week_name": week_name,
            "lessons": lessons,
            "total_lessons": len(lessons),
            "operational_alerts": operational_alerts,
        }

    async def get_carousel_schedule(self) -> Dict[str, Any]:
        """Получить общее расписание для циклической карусели информационного табло."""
        ctx = await self._get_kiosk_display_context()
        monday = ctx["monday"]
        today = local_today()
        current_dow = today.isoweekday()

        # Периоды звонков
        periods_map = await self._get_periods_map()

        day_names = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"]

        # Легенда факультетов из базы данных
        fac_sql = """
            SELECT 
                f.idfaculty,
                COALESCE(f."shortName", f.faculty, '') AS short_name,
                COALESCE(fc.color, f.color, '') AS color
            FROM public.fuculty f
            LEFT JOIN public.faculty_colors fc ON f.idfaculty = fc.idfaculty
            ORDER BY f.idfaculty;
        """
        fac_db_rows = await self.conn.fetch(fac_sql)
        fac_colors_lookup = {}
        for frow in fac_db_rows:
            s_name = (frow["short_name"] or "").strip().upper()
            if s_name and frow["color"]:
                fac_colors_lookup[s_name] = frow["color"]

        faculties = [
            {"name": "АСУ, РЭС", "color": fac_colors_lookup.get("АСУ") or fac_colors_lookup.get("РЭС") or "#FFAAFF"},
            {"name": "ПиПК", "color": fac_colors_lookup.get("ПИПК") or fac_colors_lookup.get("ППК") or "#FFFF00"},
            {"name": "СФ", "color": fac_colors_lookup.get("СФ") or "#AAFF00"},
            {"name": "ВВОТП", "color": fac_colors_lookup.get("ВВОТП") or fac_colors_lookup.get("ВВ") or "#95E7FF"},
        ]

        # 1. Список преподавателей кафедры (ПМК 1, 2)
        teachers_sql = f"""
            SELECT DISTINCT
                p.mid AS teacher_id,
                p.lastname,
                p.firstname,
                p.patronymic,
                TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name,
                {MILITARY_RANK_TITLE_EXPR} AS military_rank,
                {MILITARY_RANK_SHORT_EXPR} AS military_rank_short,
                COALESCE(cath.cathedra, pm.name_pmk, 'Кафедра') AS cathedra_name,
                (tb.embedding IS NOT NULL) AS has_photo
            FROM public.people p
            JOIN public.cathedra_personnel cp ON p.mid = cp.mid
            LEFT JOIN public.military_rank mr ON mr.id_mil_rank = cp.military_rank
            LEFT JOIN public.cathedras cath ON cp.cid = cath.idcathedra
            LEFT JOIN public.pmk pm ON cp.id_pmk = pm.id_pmk
            LEFT JOIN public.teacher_biometrics tb ON p.mid = tb.teacher_id
            WHERE cp.id_pmk IN (1, 2)
            ORDER BY p.lastname, p.firstname;
        """
        teacher_rows = await self.conn.fetch(teachers_sql)

        # 2. Все занятия из единого источника истины
        all_sched_rows, week_name, is_fallback = await self._fetch_kiosk_schedule_rows(ctx, teacher_id=None)
        operational_alerts = await get_today_operational_alerts(self.conn)
        alert_sheids = {a["sheid"] for a in operational_alerts if a.get("sheid")}

        teacher_lessons_map: Dict[int, Dict[Tuple[int, int], Dict[str, Any]]] = {}
        for r in all_sched_rows:
            dow = r["day_of_week"]
            if not (1 <= dow <= 7):
                continue
            row_monday = r["week_start_date"] or monday
            day_date = (monday if is_fallback else row_monday) + timedelta(days=dow - 1)
            p_meta = periods_map.get(r["period"]) or (
                {"pair_number": r["period"], "time_range": f"{r['period']}-я пара"}
                if isinstance(r["period"], int) and 1 <= r["period"] <= 4
                else {"pair_number": 1, "time_range": "09:00 - 10:35"}
            )
            fac_name, fac_color = resolve_faculty(r["faculty_short"], r["db_faculty_color"])
            p_num = p_meta["pair_number"]
            pair_name = f"{p_num * 2 - 1}-{p_num * 2}"

            raw_groups = list(r["all_groups"]) if r["all_groups"] else ([r["group_name"]] if r["group_name"] else ["Группа"])
            clean_groups = []
            for g in raw_groups:
                if g:
                    for sub in str(g).split(','):
                        s = sub.strip()
                        if s and s not in clean_groups:
                            clean_groups.append(s)

            lesson_dict = {
                "sheid": r["sheid"],
                "day_of_week": dow,
                "day_name": day_names[dow - 1],
                "date_str": day_date.strftime("%d.%m.%Y"),
                "pair_number": p_num,
                "pair_name": pair_name,
                "time_str": p_meta["time_range"],
                "course_title": r["course_title"] or r["course_alias"] or "Занятие",
                "course_alias": r["course_alias"] or r["course_title"] or "Занятие",
                "course_name": r["course_alias"] or r["course_title"] or "Занятие",
                "lesson_type": r["lesson_type"] or "Пара",
                "event_type": r["lesson_type"] or "Пара",
                "event_type_alias": r["lesson_type"] or "Пара",
                "lesson_num": r["lesson_num"] or 1,
                "room_name": r["room_name"] or "--",
                "all_rooms": [r["room_name"]] if r["room_name"] else [],
                "group_name": ", ".join(clean_groups) if clean_groups else "Группа",
                "all_groups": clean_groups if clean_groups else ["Группа"],
                "groups": clean_groups if clean_groups else ["Группа"],
                "groups_count": len(clean_groups),
                "faculty_name": fac_name,
                "faculty_short_name": fac_name,
                "faculty_color": fac_color,
                "has_operational_change": (r["sheid"] in alert_sheids) and (day_date == today),
            }

            mids = r["teacher_mid"] or []
            for tmid in mids:
                if tmid not in teacher_lessons_map:
                    teacher_lessons_map[tmid] = {}
                slot_key = (dow, p_num)
                if slot_key in teacher_lessons_map[tmid]:
                    existing = teacher_lessons_map[tmid][slot_key]
                    for g in clean_groups:
                        if g not in existing["all_groups"]:
                            existing["all_groups"].append(g)
                    existing["group_name"] = ", ".join(existing["all_groups"])
                    existing["groups"] = existing["all_groups"]
                    existing["groups_count"] = len(existing["all_groups"])
                else:
                    teacher_lessons_map[tmid][slot_key] = dict(lesson_dict)

        department_teachers = []
        for tr in teacher_rows:
            tmid = tr["teacher_id"]
            lessons_dict = teacher_lessons_map.get(tmid, {})
            lessons = list(lessons_dict.values())
            p_url = f"/api/v1/kiosk/photos/{tmid}" if tr["has_photo"] else None
            department_teachers.append({
                "teacher_id": tmid,
                "full_name": tr["full_name"],
                "rank": tr["military_rank"],
                "military_rank": tr["military_rank"],
                "military_rank_short": tr["military_rank_short"],
                "academic_degree": tr["military_rank"],
                "cathedra_name": tr["cathedra_name"],
                "photo_url": p_url,
                "lessons": lessons,
            })

        # 3. Формируем слайды для совместимости
        target_days = [current_dow]
        if current_dow < 6:
            target_days.append(current_dow + 1)
        if current_dow < 5:
            target_days.append(current_dow + 2)
        if current_dow >= 6:
            target_days = [1, 2]

        grouped_slides: Dict[str, Dict[str, Any]] = {}
        for r in all_sched_rows:
            dow = r["day_of_week"]
            if dow not in target_days:
                continue
            cath_name = "Кафедра"
            key = f"{dow}_{cath_name}"
            row_monday = r["week_start_date"] or monday
            day_date = (monday if is_fallback else row_monday) + timedelta(days=dow - 1)
            p_meta = periods_map.get(r["period"]) or (
                {"pair_number": r["period"], "time_range": f"{r['period']}-я пара"}
                if isinstance(r["period"], int) and 1 <= r["period"] <= 4
                else {"pair_number": 1, "time_range": "09:00 - 10:35"}
            )
            fac_name, fac_color = resolve_faculty(r["faculty_short"], r["db_faculty_color"])
            p_num = p_meta["pair_number"]

            if key not in grouped_slides:
                grouped_slides[key] = {
                    "cathedra_id": None,
                    "cathedra_name": cath_name,
                    "date_str": day_date.strftime("%d.%m.%Y"),
                    "day_name": day_names[dow - 1],
                    "teachers_set": set(),
                    "lessons": [],
                }

            grouped_slides[key]["lessons"].append({
                "sheid": r["sheid"],
                "day_of_week": dow,
                "day_name": day_names[dow - 1],
                "date_str": day_date.strftime("%d.%m.%Y"),
                "pair_number": p_num,
                "pair_name": f"{p_num * 2 - 1}-{p_num * 2}",
                "time_str": p_meta["time_range"],
                "course_title": r["course_title"] or r["course_alias"] or "Занятие",
                "course_alias": r["course_alias"] or r["course_title"] or "Занятие",
                "lesson_type": r["lesson_type"] or "Пара",
                "room_name": r["room_name"] or "--",
                "group_name": r["group_name"] or "Группа",
                "faculty_name": fac_name,
                "faculty_color": fac_color,
            })

        slides = []
        for g in grouped_slides.values():
            slides.append({
                "cathedra_id": g["cathedra_id"],
                "cathedra_name": g["cathedra_name"],
                "date_str": g["date_str"],
                "day_name": g["day_name"],
                "teacher_count": len(g["teachers_set"]),
                "lessons": g["lessons"][:12],
            })

        return {
            "success": True,
            "week_name": week_name,
            "date_str": today.strftime("%d.%m.%Y"),
            "cathedra_title": "Расписание занятий преподавателей",
            "faculties": faculties,
            "department_teachers": department_teachers,
            "slides": slides,
            "operational_alerts": operational_alerts,
        }
