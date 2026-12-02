# -*- coding: utf-8 -*-
import json
from typing import Any, Dict, List
import asyncpg

from ..notification_service import notify_schedule_change_for_teachers
from ..schedule_meta_service import ensure_stage2_tables


async def list_import_batches(conn: asyncpg.Connection, limit: int = 20) -> List[Dict[str, Any]]:
    await ensure_stage2_tables(conn)
    rows = await conn.fetch(
        """
        SELECT import_batch_id, filename, actor_username, target_variant_id,
               target_variant_name, imported_count, updated_count, status,
               created_at, rolled_back_at, rolled_back_by
        FROM public.argus_import_batches
        ORDER BY created_at DESC
        LIMIT $1;
        """,
        limit,
    )
    return [
        {
            "import_batch_id": r["import_batch_id"],
            "filename": r["filename"],
            "actor_username": r["actor_username"],
            "target_variant_id": r["target_variant_id"],
            "target_variant_name": r["target_variant_name"],
            "imported_count": r["imported_count"],
            "updated_count": r["updated_count"],
            "status": r["status"],
            "created_at": r["created_at"].strftime("%Y-%m-%d %H:%M:%S") if r["created_at"] else "",
            "rolled_back_at": r["rolled_back_at"].strftime("%Y-%m-%d %H:%M:%S") if r["rolled_back_at"] else None,
            "rolled_back_by": r["rolled_back_by"],
        }
        for r in rows
    ]


async def rollback_import_batch(
    conn: asyncpg.Connection,
    import_batch_id: str,
    actor_username: str = "system",
) -> Dict[str, Any]:
    await ensure_stage2_tables(conn)
    row = await conn.fetchrow(
        """
        SELECT import_batch_id, filename, status, snapshot_json
        FROM public.argus_import_batches
        WHERE import_batch_id = $1;
        """,
        import_batch_id,
    )
    if not row:
        raise ValueError(f"Пакет импорта '{import_batch_id}' не найден")
    if row["status"] == "rolled_back":
        raise ValueError(f"Пакет импорта '{import_batch_id}' уже был откачен ранее")

    raw_snap = row["snapshot_json"]
    if isinstance(raw_snap, str):
        snapshot = json.loads(raw_snap)
    else:
        snapshot = list(raw_snap or [])

    deleted_count = 0
    restored_count = 0
    affected_teachers: set[int] = set()

    async with conn.transaction():
        for entry in reversed(snapshot):
            op = entry.get("op")
            sheid = entry.get("sheid")
            if not sheid:
                continue
            cur_row = await conn.fetchrow(
                "SELECT teacher_mid FROM public.nnz_schedule WHERE sheid = $1;",
                sheid,
            )
            if cur_row and cur_row["teacher_mid"]:
                affected_teachers.update(int(t) for t in cur_row["teacher_mid"] if t)
            if op == "insert":
                res = await conn.execute(
                    "DELETE FROM public.nnz_schedule WHERE sheid = $1;",
                    sheid,
                )
                if res == "DELETE 1":
                    deleted_count += 1
            elif op == "update" and isinstance(entry.get("before"), dict):
                b = entry["before"]
                for t in b.get("teacher_mid") or []:
                    if t:
                        affected_teachers.add(int(t))
                res = await conn.execute(
                    """
                    UPDATE public.nnz_schedule
                    SET day_of_week = $2, period = $3, gid = $4, cid = $5,
                        pair_type_id = $6, teacher_mid = $7, rid = $8,
                        sh_var_id = $9, idcathedra = $10, lesson_num = $11
                    WHERE sheid = $1;
                    """,
                    sheid,
                    b.get("day_of_week"),
                    b.get("period"),
                    b.get("gid"),
                    b.get("cid"),
                    b.get("pair_type_id"),
                    list(b.get("teacher_mid") or []),
                    list(b.get("rid") or []),
                    b.get("sh_var_id"),
                    b.get("idcathedra"),
                    b.get("lesson_num"),
                )
                if res == "UPDATE 1":
                    restored_count += 1

        await conn.execute(
            """
            UPDATE public.argus_import_batches
            SET status = 'rolled_back',
                rolled_back_at = NOW(),
                rolled_back_by = $2
            WHERE import_batch_id = $1;
            """,
            import_batch_id,
            (actor_username or "system")[:100],
        )

    if affected_teachers:
        await notify_schedule_change_for_teachers(
            conn,
            teacher_ids=affected_teachers,
            change_type="excel_rollback",
            title="Откат импорта Excel",
            message=f"Отменен пакет импорта расписания ({row['filename']})",
            details={"import_batch_id": import_batch_id, "filename": row["filename"]},
        )

    return {
        "success": True,
        "import_batch_id": import_batch_id,
        "filename": row["filename"],
        "deleted_inserted_rows": deleted_count,
        "restored_updated_rows": restored_count,
        "message": f"Импорт '{row['filename']}' откачен: удалено новых {deleted_count}, восстановлено {restored_count}.",
    }
