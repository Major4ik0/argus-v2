# -*- coding: utf-8 -*-
import io
import json
import uuid
import logging
from datetime import date, timedelta
from typing import Any, Dict, List, Optional, Set, Tuple
import asyncpg

from ...core.time_format import local_today
from ...schemas.excel import ExcelImportResult, ExcelRowError
from ...repositories.schedule import ScheduleRepository
from ...core.calendar_utils import parse_variant_week_start
from ..notification_service import notify_schedule_change_for_teachers
from ..schedule_meta_service import (
    detect_slot_conflicts,
    ensure_stage2_tables,
    get_variant_week_start,
    record_operational_alert_if_today,
)
from .constants import _SKIP_VALUES
from .parser import (
    clean_cell,
    extract_group_name,
    fuzzy_course_lookup,
    fuzzy_group_lookup,
    load_sheet,
    lookup_teacher,
    normalize_yo,
    parse_excel_date,
    parse_slot,
    parse_subject,
    parse_teacher,
    parse_weekday,
    resolve_type,
)
from .batches import list_import_batches, rollback_import_batch
from .exporter import export_schedule_workbook

logger = logging.getLogger(__name__)


class ExcelService:
    """Сервис импорта/экспорта расписания через Excel."""

    def __init__(self, conn: asyncpg.Connection) -> None:
        self.conn = conn
        self._repo = ScheduleRepository(conn)

    async def import_schedule_from_excel(
        self,
        file_bytes: bytes,
        filename: str = "schedule.xlsx",
        sh_var_id: Optional[int] = None,
        dry_run: bool = False,
        cathedra_id: Optional[int] = None,
        actor_username: str = "system",
    ) -> ExcelImportResult:
        try:
            caches = await self._build_lookup_caches()
            s_year_id: int = caches["s_year_id"]
        except Exception as exc:
            logger.error("Ошибка при загрузке кэшей справочников БД: %s", exc)
            return ExcelImportResult(
                success=False,
                message=f"Ошибка при инициализации справочников БД: {exc}",
                total_rows=0, imported_count=0, updated_count=0,
                skipped_count=0, failed_count=1,
                errors=[ExcelRowError(row_index=0, reason=f"Справочники БД: {exc}")],
            )

        errors: List[ExcelRowError] = []
        records: List[Dict[str, Any]] = []
        unmatched_teachers: Set[str] = set()
        unmatched_courses: Set[str] = set()
        unmatched_groups: Set[str] = set()
        total_slots = 0

        try:
            ws_data = self._load_sheet(file_bytes, filename)
        except Exception as exc:
            return ExcelImportResult(
                success=False,
                message=f"Не удалось открыть файл: {exc}",
                total_rows=0, imported_count=0, updated_count=0,
                skipped_count=0, failed_count=1,
                errors=[ExcelRowError(row_index=0, reason=str(exc))],
            )

        if len(ws_data) < 3:
            return ExcelImportResult(
                success=False,
                message="Файл содержит менее 3 строк — не является корректным расписанием.",
                total_rows=0, imported_count=0, updated_count=0,
                skipped_count=0, failed_count=0,
            )

        header_row = ws_data[1]
        col_to_group_name: Dict[int, str] = {}
        for col_idx in range(2, len(header_row)):
            raw = self._clean(header_row[col_idx])
            if not raw:
                continue
            group_name = self._extract_group_name(raw)
            if group_name:
                col_to_group_name[col_idx] = group_name

        if not col_to_group_name:
            return ExcelImportResult(
                success=False,
                message="В строке 2 не найдено ни одной учебной группы (ожидаются в колонках C+).",
                total_rows=0, imported_count=0, updated_count=0,
                skipped_count=0, failed_count=0,
            )

        variant_monday: Optional[date] = None
        explicit_var_s_year_id: Optional[int] = None
        if sh_var_id:
            var_row = await self.conn.fetchrow(
                "SELECT sh_var_id, sh_var_name, s_year_id FROM public.nnz_schedule_variants WHERE sh_var_id = $1;",
                sh_var_id,
            )
            if var_row:
                explicit_var_s_year_id = var_row["s_year_id"]
                variant_monday = await get_variant_week_start(self.conn, sh_var_id)
                if variant_monday is None and var_row["sh_var_name"]:
                    variant_monday = parse_variant_week_start(var_row["sh_var_name"])

        study_year_cache: Dict[Tuple[int, bool], int] = {}
        var_cache: Dict[Tuple[date, Optional[int]], Optional[int]] = {}
        period_cache: Dict[Tuple[Optional[int], int], int] = {}

        async def _get_row_s_year_id(d: date) -> int:
            if explicit_var_s_year_id is not None:
                return explicit_var_s_year_id
            key = (d.year, d.month >= 9)
            if key not in study_year_cache:
                sunday = d + timedelta(days=7 - d.isoweekday())
                sy = await self._repo.get_study_year_id_by_date(sunday)
                study_year_cache[key] = sy or s_year_id
            return study_year_cache[key]

        current_date: Optional[date] = None
        current_day_of_week: Optional[int] = None
        row_idx = 2
        total_rows = len(ws_data)

        while row_idx < total_rows:
            row = ws_data[row_idx]

            def _cell(r: List[Any], c: int) -> str:
                return self._clean(r[c] if c < len(r) else None)

            col_a = _cell(row, 0)
            col_b = _cell(row, 1)

            if col_a:
                parsed = self._parse_date(col_a)
                if parsed:
                    current_date = parsed
                    current_day_of_week = parsed.isoweekday()
                w_day = self._parse_weekday(col_a)
                if w_day:
                    current_day_of_week = w_day
                    if variant_monday:
                        current_date = variant_monday + timedelta(days=w_day - 1)

            if current_date is None and current_day_of_week and variant_monday:
                current_date = variant_monday + timedelta(days=current_day_of_week - 1)

            pair_num = self._parse_slot(col_b)
            if pair_num is None:
                row_idx += 1
                continue

            row_teacher = ws_data[row_idx + 1] if row_idx + 1 < total_rows else []
            row_room = ws_data[row_idx + 2] if row_idx + 2 < total_rows else []
            excel_row_num = row_idx + 1

            for col_idx, group_name in col_to_group_name.items():
                subj_val = _cell(row, col_idx)
                teach_val = _cell(row_teacher, col_idx)
                room_val = _cell(row_room, col_idx)
                total_slots += 1

                if subj_val.lower() in _SKIP_VALUES:
                    continue

                if current_date is None:
                    errors.append(ExcelRowError(
                        row_index=excel_row_num,
                        reason="Не определена дата для пары (колонка A пуста выше)",
                    ))
                    continue

                gid = caches["groups"].get(group_name.lower())
                if not gid:
                    gid = self._fuzzy_group_lookup(group_name, caches["groups"])
                if not gid:
                    unmatched_groups.add(group_name)
                    continue

                parsed_subj = self._parse_subject(subj_val)
                if not parsed_subj:
                    errors.append(ExcelRowError(
                        row_index=excel_row_num,
                        reason=f"Не удалось распознать дисциплину: '{subj_val}'",
                    ))
                    continue

                course_key = parsed_subj["course_key"]
                type_letter = parsed_subj["type_letter"]
                lesson_num = parsed_subj["lesson_num"]

                cid = caches["courses"].get(course_key.lower())
                if not cid:
                    cid = self._fuzzy_course_lookup(course_key, caches["courses"])
                if not cid:
                    unmatched_courses.add(course_key)
                    continue

                pair_type_id = self._resolve_type(
                    type_letter, caches["types"], caches.get("default_type_id", 51)
                )

                mid: Optional[int] = None
                if teach_val and teach_val.lower() not in _SKIP_VALUES:
                    teacher_key = self._parse_teacher(teach_val)
                    if teacher_key:
                        mid = self._lookup_teacher(teacher_key, caches)
                    if not mid:
                        unmatched_teachers.add(teach_val)
                        continue
                else:
                    continue

                rid_list: List[int] = []
                if room_val and room_val.lower() not in _SKIP_VALUES:
                    rid = caches["rooms"].get(room_val.lower())
                    if rid:
                        rid_list.append(rid)

                row_s_year_id = await _get_row_s_year_id(current_date)
                resolved_var_id = sh_var_id
                if resolved_var_id is None:
                    week_monday = current_date - timedelta(days=current_date.isoweekday() - 1)
                    var_cache_key = (week_monday, row_s_year_id)
                    if var_cache_key not in var_cache:
                        try:
                            var_cache[var_cache_key] = await self._repo.get_sh_var_id_by_date(
                                current_date, row_s_year_id
                            )
                        except Exception as exc:
                            logger.warning("Не удалось определить sh_var_id для %s: %s", current_date, exc)
                            var_cache[var_cache_key] = None
                    resolved_var_id = var_cache[var_cache_key]
                if not resolved_var_id:
                    errors.append(ExcelRowError(
                        row_index=excel_row_num,
                        reason=f"Не найден вариант расписания для даты {current_date}",
                    ))
                    continue

                p_cache_key = (row_s_year_id, pair_num)
                if p_cache_key not in period_cache:
                    try:
                        period_cache[p_cache_key] = await self._repo.get_period_lid(row_s_year_id, pair_num)
                    except Exception as exc:
                        logger.warning("Не удалось определить period lid для пары %d: %s", pair_num, exc)
                        period_cache[p_cache_key] = caches.get("default_period_lids", {}).get(pair_num, 3)
                period_lid = period_cache[p_cache_key]

                resolved_cathedra_id = (
                    cathedra_id
                    or caches["teacher_cathedra"].get(mid)
                    or caches["group_cathedra"].get(gid)
                    or caches.get("default_cathedra_id")
                )

                records.append({
                    "day_of_week": current_date.isoweekday(),
                    "period": period_lid,
                    "gid": gid,
                    "cid": cid,
                    "pair_type_id": pair_type_id,
                    "teacher_mid": [mid],
                    "rid": rid_list,
                    "sh_var_id": resolved_var_id,
                    "idcathedra": resolved_cathedra_id,
                    "lesson_num": lesson_num,
                    "_date": current_date,
                    "_pair_num": pair_num,
                    "_group": group_name,
                    "_excel_row": excel_row_num,
                })

            row_idx += 3

        conflicts = await self._collect_import_conflicts(records)

        inserted_count = 0
        updated_count = 0
        created_ids: List[int] = []
        import_batch_id: Optional[str] = None
        snapshot_entries: List[Dict[str, Any]] = []
        today_date = local_today()
        today_touched_sheids: List[int] = []

        if not dry_run and records:
            try:
                await ensure_stage2_tables(self.conn)
                import_batch_id = str(uuid.uuid4())
                async with self.conn.transaction():
                    # Serialize imports that can write to the same schedule slots.
                    await self.conn.fetch(
                        """
                        SELECT sh_var_id FROM public.nnz_schedule_variants
                        WHERE sh_var_id = ANY($1::int[])
                        ORDER BY sh_var_id
                        FOR NO KEY UPDATE;
                        """,
                        sorted({item["sh_var_id"] for item in records}),
                    )
                    for item in records:
                        existing_row = await self.conn.fetchrow(
                            """
                            SELECT sheid, day_of_week, period, gid, cid, pair_type_id,
                                   teacher_mid, rid, sh_var_id, idcathedra, lesson_num
                            FROM public.nnz_schedule
                            WHERE sh_var_id = $1 AND day_of_week = $2
                              AND period = $3 AND gid = $4
                            LIMIT 1;
                            """,
                            item["sh_var_id"],
                            item["day_of_week"],
                            item["period"],
                            item["gid"],
                        )
                        if existing_row:
                            existing = existing_row["sheid"]
                            snapshot_entries.append({
                                "op": "update",
                                "sheid": existing,
                                "before": {
                                    "day_of_week": existing_row["day_of_week"],
                                    "period": existing_row["period"],
                                    "gid": existing_row["gid"],
                                    "cid": existing_row["cid"],
                                    "pair_type_id": existing_row["pair_type_id"],
                                    "teacher_mid": list(existing_row["teacher_mid"] or []),
                                    "rid": list(existing_row["rid"] or []),
                                    "sh_var_id": existing_row["sh_var_id"],
                                    "idcathedra": existing_row["idcathedra"],
                                    "lesson_num": existing_row["lesson_num"],
                                },
                            })
                            await self.conn.execute(
                                """
                                UPDATE public.nnz_schedule
                                SET cid=$1, pair_type_id=$2, teacher_mid=$3,
                                    rid=$4, idcathedra=$5, lesson_num=$6
                                WHERE sheid=$7;
                                """,
                                item["cid"], item["pair_type_id"],
                                item["teacher_mid"], item["rid"],
                                item["idcathedra"], item["lesson_num"],
                                existing,
                            )
                            updated_count += 1
                            created_ids.append(existing)
                            if item.get("_date") == today_date:
                                today_touched_sheids.append(existing)
                        else:
                            new_id = await self.conn.fetchval(
                                """
                                INSERT INTO public.nnz_schedule (
                                    day_of_week, period, gid, cid, pair_type_id,
                                    teacher_mid, rid, sh_var_id, idcathedra, lesson_num
                                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
                                RETURNING sheid;
                                """,
                                item["day_of_week"], item["period"],
                                item["gid"], item["cid"], item["pair_type_id"],
                                item["teacher_mid"], item["rid"],
                                item["sh_var_id"], item["idcathedra"],
                                item["lesson_num"],
                            )
                            if new_id:
                                snapshot_entries.append({"op": "insert", "sheid": new_id})
                                inserted_count += 1
                                created_ids.append(new_id)
                                if item.get("_date") == today_date:
                                    today_touched_sheids.append(new_id)

                    first_var_id = records[0].get("sh_var_id") if records else None
                    first_var_name = None
                    if first_var_id:
                        first_var_name = await self.conn.fetchval(
                            "SELECT sh_var_name FROM public.nnz_schedule_variants WHERE sh_var_id = $1;",
                            first_var_id,
                        )
                    await self.conn.execute(
                        """
                        INSERT INTO public.argus_import_batches (
                            import_batch_id, filename, actor_username,
                            target_variant_id, target_variant_name,
                            imported_count, updated_count, status, snapshot_json
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'applied', $8::jsonb);
                        """,
                        import_batch_id,
                        filename[:255],
                        (actor_username or "system")[:100],
                        first_var_id,
                        first_var_name,
                        inserted_count,
                        updated_count,
                        json.dumps(snapshot_entries, ensure_ascii=False),
                    )
                    for touched_id in today_touched_sheids[:5]:
                        await record_operational_alert_if_today(
                            self.conn,
                            sheid=touched_id,
                            change_type="excel_update",
                            title=f"Оперативное обновление расписания из Excel ({filename})",
                            event_date=today_date,
                            actor_username=actor_username,
                            details={"import_batch_id": import_batch_id},
                        )

                    # Групповые персональные уведомления преподавателям по импортированным парам
                    teacher_dates: Dict[int, Set[str]] = {}
                    for snap in snapshot_entries:
                        b = snap.get("before") or {}
                        for old_tid in b.get("teacher_mid") or []:
                            if old_tid:
                                teacher_dates.setdefault(int(old_tid), set())
                    for rec in records:
                        d_str = rec["_date"].strftime("%d.%m.%Y") if rec.get("_date") else ""
                        for tid in rec.get("teacher_mid") or []:
                            if tid:
                                s_dates = teacher_dates.setdefault(int(tid), set())
                                if d_str:
                                    s_dates.add(d_str)
                    for tid, d_set in teacher_dates.items():
                        dates_list = sorted(d_set)[:4]
                        dates_text = ", ".join(dates_list)
                        msg = (
                            f"Расписание обновлено при импорте Excel ({filename}). Затронутые даты: {dates_text}"
                            if dates_text
                            else f"Расписание обновлено при импорте Excel ({filename})"
                        )
                        await notify_schedule_change_for_teachers(
                            self.conn,
                            teacher_ids=[tid],
                            change_type="excel_import",
                            title="Обновление расписания (Excel)",
                            message=msg,
                            details={"filename": filename, "import_batch_id": import_batch_id, "dates": dates_list},
                        )
            except Exception as exc:
                return ExcelImportResult(
                    success=False,
                    message=f"Ошибка при записи в базу данных: {exc}",
                    total_rows=total_slots,
                    imported_count=0, updated_count=0,
                    skipped_count=total_slots,
                    failed_count=1,
                    errors=errors[:200],
                    conflicts=conflicts[:200],
                    unmatched_teachers=sorted(unmatched_teachers),
                    unmatched_courses=sorted(unmatched_courses),
                    unmatched_groups=sorted(unmatched_groups),
                )
        else:
            inserted_count = len(records)

        total_failed = len(errors)
        total_skipped = total_slots - len(records) - total_failed
        success_flag = (inserted_count + updated_count) > 0 or dry_run

        msg_parts = [
            f"Всего слотов: {total_slots}.",
            f"{'(dry_run) ' if dry_run else ''}Добавлено: {inserted_count}, обновлено: {updated_count}.",
            f"Пропущено: {max(0, total_skipped)}, ошибок: {total_failed}.",
        ]
        if unmatched_teachers:
            msg_parts.append(f"Не найдено преподавателей: {len(unmatched_teachers)}.")
        if unmatched_courses:
            msg_parts.append(f"Не найдено дисциплин: {len(unmatched_courses)}.")
        if unmatched_groups:
            msg_parts.append(f"Не найдено групп: {len(unmatched_groups)}.")

        detected_dates = sorted(list({r["_date"].isoformat() for r in records if "_date" in r}))
        target_variant_name: Optional[str] = None
        if records:
            first_var_id = records[0].get("sh_var_id")
            if first_var_id:
                try:
                    row = await self.conn.fetchrow(
                        "SELECT sh_var_name FROM public.nnz_schedule_variants WHERE sh_var_id = $1;",
                        first_var_id,
                    )
                    if row:
                        target_variant_name = row["sh_var_name"]
                except Exception:
                    pass

        return ExcelImportResult(
            success=success_flag,
            message=" ".join(msg_parts),
            import_batch_id=import_batch_id,
            total_rows=total_slots,
            imported_count=inserted_count,
            updated_count=updated_count,
            skipped_count=max(0, total_skipped),
            failed_count=total_failed,
            stats={
                "inserted": inserted_count,
                "updated": updated_count,
                "skipped": max(0, total_skipped),
                "dry_run": dry_run,
                "valid_records": len(records),
                "conflicts_count": len(conflicts),
            },
            errors=errors[:200],
            conflicts=conflicts[:200],
            created_ids=created_ids,
            unmatched_teachers=sorted(unmatched_teachers),
            unmatched_courses=sorted(unmatched_courses),
            unmatched_groups=sorted(unmatched_groups),
            detected_dates=detected_dates,
            target_variant_name=target_variant_name,
        )

    async def _collect_import_conflicts(self, records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        conflicts: List[Dict[str, Any]] = []
        seen_in_file_room: Dict[Tuple[int, int, int, int], Dict[str, Any]] = {}
        seen_in_file_teacher: Dict[Tuple[int, int, int, int], Dict[str, Any]] = {}
        seen_in_file_group: Dict[Tuple[int, int, int, int], Dict[str, Any]] = {}

        for item in records:
            slot_conflicts = await detect_slot_conflicts(
                self.conn,
                sh_var_id=item["sh_var_id"],
                day_of_week=item["day_of_week"],
                period_lid=item["period"],
                gid=item["gid"],
                teacher_mids=item["teacher_mid"],
                room_ids=item["rid"],
            )
            for sc in slot_conflicts:
                if sc["conflict_type"] == "group":
                    continue
                conflicts.append({
                    **sc,
                    "row_index": item.get("_excel_row"),
                    "date": item.get("_date").isoformat() if item.get("_date") else None,
                    "group": item.get("_group"),
                })

            sv, dw, pr = item["sh_var_id"], item["day_of_week"], item["period"]
            grp_key = (sv, dw, pr, item["gid"])
            if grp_key in seen_in_file_group:
                conflicts.append({
                    "conflict_type": "group",
                    "severity": "warning",
                    "row_index": item.get("_excel_row"),
                    "date": item.get("_date").isoformat() if item.get("_date") else None,
                    "group": item.get("_group"),
                    "message": f"Дублирование в файле Excel для группы {item.get('_group')} (строка {item.get('_excel_row')})",
                })
            else:
                seen_in_file_group[grp_key] = item

            for r_id in item["rid"]:
                rk = (sv, dw, pr, r_id)
                if rk in seen_in_file_room and seen_in_file_room[rk]["gid"] != item["gid"]:
                    conflicts.append({
                        "conflict_type": "room",
                        "severity": "warning",
                        "row_index": item.get("_excel_row"),
                        "date": item.get("_date").isoformat() if item.get("_date") else None,
                        "group": item.get("_group"),
                        "message": f"Конфликт аудитории #{r_id} внутри файла Excel между {seen_in_file_room[rk].get('_group')} и {item.get('_group')}",
                    })
                else:
                    seen_in_file_room[rk] = item

            for t_id in item["teacher_mid"]:
                tk = (sv, dw, pr, t_id)
                if tk in seen_in_file_teacher and seen_in_file_teacher[tk]["gid"] != item["gid"]:
                    conflicts.append({
                        "conflict_type": "teacher",
                        "severity": "warning",
                        "row_index": item.get("_excel_row"),
                        "date": item.get("_date").isoformat() if item.get("_date") else None,
                        "group": item.get("_group"),
                        "message": f"Конфликт преподавателя #{t_id} внутри файла Excel между {seen_in_file_teacher[tk].get('_group')} и {item.get('_group')}",
                    })
                else:
                    seen_in_file_teacher[tk] = item

        return conflicts

    @staticmethod
    async def list_import_batches(conn: asyncpg.Connection, limit: int = 20) -> List[Dict[str, Any]]:
        return await list_import_batches(conn, limit=limit)

    @staticmethod
    async def rollback_import_batch(
        conn: asyncpg.Connection,
        import_batch_id: str,
        actor_username: str = "system",
    ) -> Dict[str, Any]:
        return await rollback_import_batch(conn, import_batch_id, actor_username=actor_username)

    def _load_sheet(self, file_bytes: bytes, filename: str) -> List[List[Any]]:
        return load_sheet(file_bytes, filename)

    def _load_xlsx(self, file_bytes: bytes) -> List[List[Any]]:
        from .parser import load_xlsx
        return load_xlsx(file_bytes)

    def _load_xls(self, file_bytes: bytes) -> List[List[Any]]:
        from .parser import load_xls
        return load_xls(file_bytes)

    async def _build_lookup_caches(self) -> Dict[str, Any]:
        s_year_id: int = await self._repo.get_study_year_id_by_date(local_today()) or 35

        grp_rows = await self.conn.fetch("SELECT gid, LOWER(TRIM(name)) AS key, idcathedra FROM public.groupname;")
        groups_map: Dict[str, int] = {r["key"]: r["gid"] for r in grp_rows}
        group_cathedra_map: Dict[int, int] = {
            r["gid"]: r["idcathedra"] for r in grp_rows if r["idcathedra"] is not None
        }

        crs_rows = await self.conn.fetch(
            "SELECT cid, LOWER(TRIM(COALESCE(alias,''))) AS alias, "
            "LOWER(TRIM(COALESCE(title,''))) AS title FROM public.courses;"
        )
        courses_map: Dict[str, int] = {}
        for r in crs_rows:
            if r["alias"]:
                courses_map[r["alias"]] = r["cid"]
            if r["title"]:
                courses_map[r["title"]] = r["cid"]

        type_rows = await self.conn.fetch(
            "SELECT typeid, LOWER(TRIM(COALESCE(alias, ''))) AS alias, "
            "LOWER(TRIM(COALESCE(typename, ''))) AS typename FROM public.eventtools ORDER BY typeid;"
        )
        types_map: Dict[str, int] = {}
        first_type_id: Optional[int] = None
        for r in type_rows:
            tid = r["typeid"]
            if first_type_id is None:
                first_type_id = tid
            if r["alias"]:
                types_map[r["alias"]] = tid
            if r["typename"]:
                types_map[r["typename"]] = tid
        default_type_id = types_map.get("л") or types_map.get("гз") or first_type_id or 51

        period_rows = await self.conn.fetch(
            "SELECT lid, short_time FROM public.periods ORDER BY s_year_id DESC, lid ASC;"
        )
        default_period_lids: Dict[int, int] = {}
        for pr in period_rows:
            st = (pr["short_time"] or "").lower()
            for pn in (1, 2, 3, 4):
                if f"{pn}-я" in st and pn not in default_period_lids:
                    default_period_lids[pn] = pr["lid"]

        room_rows = await self.conn.fetch(
            "SELECT rid, LOWER(TRIM(short_name)) AS key FROM public.rooms WHERE short_name IS NOT NULL;"
        )
        rooms_map: Dict[str, int] = {r["key"]: r["rid"] for r in room_rows}

        teacher_rows = await self.conn.fetch(
            """
            SELECT DISTINCT p.mid,
                   cp.cid AS cathedra_id,
                   LOWER(TRIM(p.lastname))   AS lastname,
                   LOWER(LEFT(TRIM(p.firstname), 1))   AS init1,
                   LOWER(LEFT(TRIM(COALESCE(p.patronymic, '')), 1)) AS init2
            FROM public.people p
            JOIN public.cathedra_personnel cp ON cp.mid = p.mid
            WHERE cp.id_pmk IN (1, 2)
              AND p.lastname IS NOT NULL
              AND p.firstname IS NOT NULL;
            """
        )
        teachers_map: Dict[Tuple[str, str, str], int] = {}
        teachers_map_no_patronymic: Dict[Tuple[str, str], int] = {}
        teacher_cathedra_map: Dict[int, int] = {}
        default_cathedra_id: Optional[int] = None
        for r in teacher_rows:
            last = self._normalize_yo(r["lastname"])
            i1 = r["init1"] or ""
            i2 = r["init2"] or ""
            key3 = (last, i1, i2)
            key2 = (last, i1)
            if key3 not in teachers_map:
                teachers_map[key3] = r["mid"]
            if key2 not in teachers_map_no_patronymic:
                teachers_map_no_patronymic[key2] = r["mid"]
            if r["cathedra_id"] is not None:
                teacher_cathedra_map.setdefault(r["mid"], r["cathedra_id"])
                if default_cathedra_id is None:
                    default_cathedra_id = r["cathedra_id"]
        if default_cathedra_id is None:
            default_cathedra_id = await self.conn.fetchval("SELECT cid FROM public.cathedra_personnel LIMIT 1;") or 151

        variants = await self.conn.fetch("SELECT sh_var_id, sh_var_name, s_year_id FROM public.nnz_schedule_variants;")
        variants_map = {r["sh_var_id"]: r["sh_var_name"] for r in variants}

        return {
            "s_year_id": s_year_id,
            "groups": groups_map,
            "group_cathedra": group_cathedra_map,
            "courses": courses_map,
            "types": types_map,
            "default_type_id": default_type_id,
            "default_period_lids": default_period_lids,
            "rooms": rooms_map,
            "teachers": teachers_map,
            "teachers2": teachers_map_no_patronymic,
            "teacher_cathedra": teacher_cathedra_map,
            "default_cathedra_id": default_cathedra_id,
            "variants": variants_map,
        }

    _clean = staticmethod(clean_cell)
    _normalize_yo = staticmethod(normalize_yo)
    _parse_weekday = staticmethod(parse_weekday)
    _parse_date = staticmethod(parse_excel_date)
    _parse_slot = staticmethod(parse_slot)
    _extract_group_name = staticmethod(extract_group_name)
    _parse_subject = staticmethod(parse_subject)
    _resolve_type = staticmethod(resolve_type)
    _fuzzy_group_lookup = staticmethod(fuzzy_group_lookup)
    _fuzzy_course_lookup = staticmethod(fuzzy_course_lookup)

    def _parse_teacher(self, text: str) -> Optional[Tuple[str, str, str]]:
        return parse_teacher(text)

    def _lookup_teacher(self, teacher_key: Tuple[str, str, str], caches: Dict[str, Any]) -> Optional[int]:
        return lookup_teacher(teacher_key, caches)

    async def export_schedule_to_excel(
        self,
        group_id: Optional[int] = None,
        teacher_id: Optional[int] = None,
        sh_var_id: Optional[int] = 1,
    ) -> io.BytesIO:
        return await export_schedule_workbook(
            self.conn,
            group_id=group_id,
            teacher_id=teacher_id,
            sh_var_id=sh_var_id,
        )
