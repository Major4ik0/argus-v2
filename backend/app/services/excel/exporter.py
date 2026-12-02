# -*- coding: utf-8 -*-
import io
from typing import Any, List, Optional
import asyncpg
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side


async def export_schedule_workbook(
    conn: asyncpg.Connection,
    group_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    sh_var_id: Optional[int] = 1,
) -> io.BytesIO:
    """Формирование красиво оформленного отчета расписания в Excel."""
    conditions = ["s.sh_var_id = $1"]
    params: List[Any] = [sh_var_id]

    if group_id:
        params.append(group_id)
        conditions.append(f"s.gid = ${len(params)}")

    if teacher_id:
        params.append(teacher_id)
        conditions.append(f"${len(params)} = ANY(s.teacher_mid)")

    sql = f"""
        SELECT
            s.day_of_week,
            s.period,
            COALESCE(g.name, '-') AS group_name,
            COALESCE(c.alias, c.title, '-') AS course_name,
            COALESCE(e.alias, '-') AS event_type,
            (
                SELECT TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic))
                FROM people p WHERE p.mid = ANY(s.teacher_mid) LIMIT 1
            ) AS teacher_name,
            (
                SELECT r.short_name
                FROM rooms r WHERE r.rid = ANY(s.rid) LIMIT 1
            ) AS room_name
        FROM public.nnz_schedule s
        LEFT JOIN groupname g ON g.gid = s.gid
        LEFT JOIN courses c ON c.cid = s.cid
        LEFT JOIN eventtools e ON e.typeid = s.pair_type_id
        WHERE {' AND '.join(conditions)}
        ORDER BY s.day_of_week, s.period;
    """
    rows = await conn.fetch(sql, *params)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Расписание занятий"

    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Arial", size=11, bold=True, color="FFFFFF")
    regular_font = Font(name="Arial", size=10)
    center_align = Alignment(horizontal="center", vertical="center")
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1"),
    )

    headers = ["День недели", "Пара", "Группа", "Дисциплина", "Тип занятия", "Преподаватель", "Аудитория"]
    ws.append(headers)
    for col_num in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_num)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = center_align

    day_names = {1: "ПН", 2: "ВТ", 3: "СР", 4: "ЧТ", 5: "ПТ", 6: "СБ", 7: "ВС"}
    for row_data in rows:
        ws.append([
            day_names.get(row_data["day_of_week"], str(row_data["day_of_week"])),
            row_data["period"],
            row_data["group_name"],
            row_data["course_name"],
            row_data["event_type"],
            row_data["teacher_name"] or "-",
            row_data["room_name"] or "-",
        ])

    for row in ws.iter_rows(min_row=2, max_row=ws.max_row, min_col=1, max_col=7):
        for cell in row:
            cell.font = regular_font
            cell.border = thin_border
            if cell.column in (1, 2, 7):
                cell.alignment = center_align

    for col in ws.columns:
        max_len = max((len(str(cell.value or "")) for cell in col), default=10)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output
