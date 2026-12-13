"""Role catalogue and transactional permission changes for explicit selections."""
import hashlib
import json
import secrets
from typing import Literal

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, StrictBool

from ...core.database import get_db_connection
from ...core.security import AuthenticatedUser, require_root, require_user_manager
from ...services.admin_service import (
    PERMISSION_KEYS, PROTECTED_PERMISSION_KEYS, ROLE_DEFAULT_PERMISSIONS, USER_SELECT,
    AdminService, _row_to_user_dict, _update_user_cache_entry, permission_flags,
)
from ...services.audit_service import log_audit_event

router = APIRouter()
Kind = Literal["roles", "templates"]
TABLES = {"roles": "argus_roles", "templates": "argus_permission_templates"}
SYSTEM_NAMES = {"root": "ROOT", "admin": "Администратор", "laborant": "Диспетчер", "user": "Пользователь"}
LOCK = "SELECT pg_advisory_xact_lock(684223, 1)"


class EntryName(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class Entry(EntryName):
    description: str = Field("", max_length=500)
    permissions: dict[str, StrictBool] = Field(default_factory=dict, max_length=40)


class Selection(BaseModel):
    usernames: list[str] = Field(min_length=1, max_length=100)
    operation: Literal["role", "template", "permissions", "activate", "disable", "copy"]
    role: str | None = Field(None, max_length=32)
    template: str | None = Field(None, max_length=32)
    permissions: dict[str, StrictBool] = Field(default_factory=dict, max_length=40)
    source: str | None = Field(None, max_length=100)
    keys: list[str] = Field(default_factory=list, max_length=40)
    revision: str | None = Field(None, max_length=64)


def _entry(row):
    return {**dict(row), "permissions": permission_flags(row["permissions"]), "system": False}


def _flags(flags):
    if set(flags) - set(PERMISSION_KEYS):
        raise HTTPException(422, "Неизвестное или неделегируемое разрешение")
    return flags


async def _catalogue(conn):
    counts = dict(await conn.fetch("SELECT role, count(*) FROM public.argus_users GROUP BY role"))
    roles = [
        {"id": key, "name": label, "description": "", "system": True, "permissions": ROLE_DEFAULT_PERMISSIONS[key],
         "assigned": counts.get(key, 0)}
        for key, label in SYSTEM_NAMES.items()
    ]
    roles.extend({**_entry(row), "assigned": counts.get(row["id"], 0)}
                 for row in await conn.fetch("SELECT * FROM public.argus_roles ORDER BY name, id"))
    templates = [_entry(row) for row in await conn.fetch("SELECT * FROM public.argus_permission_templates ORDER BY name, id")]
    return {"roles": roles, "templates": templates, "protected": sorted(PROTECTED_PERMISSION_KEYS)}


@router.get("")
async def catalogue(
    response: Response,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    response.headers["Cache-Control"] = "no-store"
    return await _catalogue(conn)


async def _root_in_transaction(conn, actor):
    await conn.execute(LOCK)
    user = await AdminService(conn).get_user_by_username(actor.username)
    if not user or not user["is_active"] or user["role"] != "root":
        raise HTTPException(403, "Требуются полномочия ROOT")


async def _write_entry(conn, request, actor, kind, body, *, identifier=None, source=None):
    table = TABLES[kind]
    name = body.name.strip()
    if not name or (kind == "roles" and name.casefold() in {item.casefold() for item in SYSTEM_NAMES.values()}):
        raise HTTPException(422, "Задайте уникальное название")
    async with conn.transaction():
        await _root_in_transaction(conn, actor)
        if source:
            if kind == "roles" and source in SYSTEM_NAMES and source != "root":
                content = Entry(name=name, permissions=ROLE_DEFAULT_PERMISSIONS[source])
            else:
                record = await conn.fetchrow(f"SELECT * FROM public.{table} WHERE id = $1", source)
                if record is None:
                    raise HTTPException(404, "Доступный для копирования объект не найден")
                content = Entry(name=name, description=record["description"], permissions=permission_flags(record["permissions"]))
        else:
            content = body
        flags = _flags(content.permissions)
        try:
            if identifier:
                result = await conn.fetchrow(
                    f"UPDATE public.{table} SET name=$2, description=$3, permissions=$4::jsonb WHERE id=$1 RETURNING *",
                    identifier, name, content.description.strip(), json.dumps(flags),
                )
            else:
                prefix = "role_" if kind == "roles" else "tpl_"
                result = await conn.fetchrow(
                    f"INSERT INTO public.{table} (id,name,description,permissions) VALUES ($1,$2,$3,$4::jsonb) RETURNING *",
                    prefix + secrets.token_hex(12), name, content.description.strip(), json.dumps(flags),
                )
        except asyncpg.UniqueViolationError as error:
            raise HTTPException(409, "Название уже используется") from error
        if result is None:
            raise HTTPException(404, "Изменяемый объект не найден")
        await log_audit_event(
            conn, request=request, actor=actor, action_type="ACCESS_ENTRY_" + ("UPDATE" if identifier else "CREATE"),
            entity_type=kind, entity_id=result["id"],
            details={"name": name, "permissions": flags, "copied_from": source, "result": "success"},
        )
    return _entry(result)


@router.post("/{kind}", status_code=201)
async def create_entry(
    kind: Kind, body: Entry, request: Request,
    actor: AuthenticatedUser = Depends(require_root), conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await _write_entry(conn, request, actor, kind, body)


@router.put("/{kind}/{entry_id}")
async def update_entry(
    kind: Kind, entry_id: str, body: Entry, request: Request,
    actor: AuthenticatedUser = Depends(require_root), conn: asyncpg.Connection = Depends(get_db_connection),
):
    if kind == "roles" and entry_id in SYSTEM_NAMES:
        raise HTTPException(403, "Системная роль защищена")
    return await _write_entry(conn, request, actor, kind, body, identifier=entry_id)


@router.post("/{kind}/{entry_id}/copy", status_code=201)
async def copy_entry(
    kind: Kind, entry_id: str, body: EntryName, request: Request,
    actor: AuthenticatedUser = Depends(require_root), conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await _write_entry(conn, request, actor, kind, body, source=entry_id)


@router.delete("/{kind}/{entry_id}", status_code=204)
async def delete_entry(
    kind: Kind, entry_id: str, request: Request,
    actor: AuthenticatedUser = Depends(require_root), conn: asyncpg.Connection = Depends(get_db_connection),
):
    if kind == "roles" and entry_id in SYSTEM_NAMES:
        raise HTTPException(403, "Системная роль защищена")
    async with conn.transaction():
        await _root_in_transaction(conn, actor)
        if kind == "roles" and await conn.fetchval("SELECT EXISTS(SELECT 1 FROM public.argus_users WHERE role=$1)", entry_id):
            raise HTTPException(409, "Сначала снимите роль с назначенных пользователей")
        if await conn.execute(f"DELETE FROM public.{TABLES[kind]} WHERE id=$1", entry_id) == "DELETE 0":
            raise HTTPException(404, "Объект не найден")
        await log_audit_event(conn, request=request, actor=actor, action_type="ACCESS_ENTRY_DELETE",
                              entity_type=kind, entity_id=entry_id, details={"result": "success"})
    return Response(status_code=204)


async def _selection(conn, actor, body, *, lock=False):
    service = AdminService(conn)
    initiator = await service.get_user_by_username(actor.username)
    if not initiator or not initiator["is_active"] or not initiator["permissions"].get("tab_security"):
        raise HTTPException(403, "Доступ к операциям отозван")
    names = sorted({name.strip().lower() for name in body.usernames})
    if any(not name or len(name) > 100 for name in names):
        raise HTTPException(422, "Проверьте список пользователей")
    options = {}
    if body.operation == "role":
        if not body.role or body.role == "root" or body.role in ("owner", "superadmin"):
            raise HTTPException(403, "Массовое назначение ROOT запрещено")
        options["role"] = body.role
    elif body.operation == "template":
        template = await conn.fetchval("SELECT permissions FROM public.argus_permission_templates WHERE id=$1", body.template)
        if template is None:
            raise HTTPException(404, "Шаблон не найден")
        options.update(permissions=permission_flags(template), merge_permissions=True)
    elif body.operation == "permissions":
        if not body.permissions:
            raise HTTPException(422, "Выберите разрешения для изменения")
        options.update(permissions=_flags(body.permissions), merge_permissions=True)
    elif body.operation == "copy":
        source = await service.get_user_by_username(body.source or "")
        if not source or source["role"] == "root" or source["username"] in names:
            raise HTTPException(403, "Выберите другого пользователя без роли ROOT")
        if len(names) != 1 or not body.keys or set(body.keys) - set(PERMISSION_KEYS):
            raise HTTPException(422, "Выберите получателя и разрешения")
        if set(body.keys) & PROTECTED_PERMISSION_KEYS:
            raise HTTPException(403, "Защищённые разрешения нельзя копировать")
        if initiator["role"] != "root" and any(
            enabled and not initiator["permissions"].get(key) for key, enabled in source["permissions"].items()
        ):
            raise HTTPException(403, "Недостаточно полномочий для копирования прав источника")
        options.update(permissions={key: source["permissions"][key] for key in body.keys}, merge_permissions=True)
    else:
        options["is_active"] = body.operation == "activate"

    lock_rows = " FOR UPDATE OF u" if lock else ""
    rows = await conn.fetch(USER_SELECT + " WHERE LOWER(u.username) = ANY($1::text[]) ORDER BY u.id" + lock_rows, names)
    if len(rows) != len(names):
        raise HTTPException(409, "Одна из выбранных учётных записей больше не существует")
    current = [_row_to_user_dict(row) for row in rows]
    if any(user["role"] == "root" for user in current):
        raise HTTPException(403, "Операция с учётной записью ROOT выполняется только в карточке")
    proposed = []
    defaults = {}
    try:
        for user in current:
            role = options.get("role", user["role"])
            if role not in defaults:
                defaults[role] = await service.role_permissions(role)
            proposed.append(await service.prepare_user_change(
                user, username=user["username"], actor=initiator, defaults=defaults[role], **options,
            ))
    except (PermissionError, ValueError) as error:
        raise HTTPException(403 if isinstance(error, PermissionError) else 422, str(error)) from error

    changes = []
    for user, after in zip(current, proposed):
        changed = {}
        for key in ("role", "is_active"):
            if user[key] != after[key]:
                changed[key] = [user[key], after[key]]
        for key in PERMISSION_KEYS:
            if user["permissions"][key] != after["permissions"][key] or (
                user["permission_overrides"].get(key) != after["permission_overrides"].get(key)
            ):
                changed[key] = [user["permissions"][key], after["permissions"][key]]
        changes.append({"username": user["username"], "changes": changed})
    state = [
        initiator["username"], body.operation, options, changes,
        [[user["id"], user["updated_at"], user["permission_overrides"], user["permissions"]] for user in current],
        proposed,
    ]
    revision = hashlib.sha256(json.dumps(state, sort_keys=True).encode()).hexdigest()
    writes = [after for summary, after in zip(changes, proposed) if summary["changes"]]
    return {"count": len(names), "changes": changes, "revision": revision}, writes


@router.post("/bulk/preview")
async def preview_selection(
    body: Selection, actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    async with conn.transaction(isolation="repeatable_read", readonly=True):
        preview, _ = await _selection(conn, actor, body)
    return preview


@router.post("/bulk/apply")
async def apply_selection(
    body: Selection, request: Request, actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    try:
        async with conn.transaction():
            await conn.execute(LOCK)
            preview, writes = await _selection(conn, actor, body, lock=True)
            if preview["revision"] != body.revision:
                raise HTTPException(409, "Права или записи изменились. Повторите предварительный просмотр")
            if writes:
                await conn.execute("SELECT set_config('argus.session_actor', $1, true)", actor.username)
                await conn.execute("""
                    UPDATE public.argus_users AS u
                    SET role = x.role, is_active = x.is_active, permissions = x.permissions,
                        custom_permissions = x.permissions, permission_overrides = x.permission_overrides,
                        updated_at = clock_timestamp()
                    FROM jsonb_to_recordset($1::jsonb) AS x
                        (username text, role text, is_active bool, permissions jsonb, permission_overrides jsonb)
                    WHERE LOWER(u.username) = x.username
                """, json.dumps(writes))
            await log_audit_event(
                conn, request=request, actor=actor, action_type="ACCESS_BULK_" + body.operation.upper(),
                entity_type="argus_users", details={"changed": len(writes), "result": "success", **preview},
            )
    except HTTPException as error:
        await log_audit_event(
            conn, request=request, actor=actor, action_type="ACCESS_BULK_DECLINED",
            entity_type="argus_users",
            details={"action": body.operation, "selected": len(body.usernames), "status": error.status_code, "result": "denied"},
        )
        raise
    if writes:
        selected = await conn.fetch(USER_SELECT + " WHERE LOWER(u.username) = ANY($1::text[])",
                                    [write["username"] for write in writes])
        for row in selected:
            _update_user_cache_entry(_row_to_user_dict(row))
    return {"count": preview["count"], "updated": len(writes), "changes": preview["changes"]}
