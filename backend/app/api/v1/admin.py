# backend/app/api/v1/admin.py
# -*- coding: utf-8 -*-
import hashlib
import os
import sys
import json
import asyncio
import secrets
import platform
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone
import cv2
import asyncpg
from fastapi import APIRouter, HTTPException, Depends, status, Request, Response
from pydantic import BaseModel

from ...services.ad_auth import authenticate_ad
from ...services.admin_service import (
    AdminService,
    ADMIN_ROLE_KEYS,
    OWNER_LOGINS,
    PERMISSION_KEYS,
    SUPERADMINS,
    default_permissions_dict,
    get_user_permissions_sync,
    is_superadmin_sync,
    is_user_admin_sync,
    resolve_session_cache,
    verify_password,
)
from ...core.config import settings, DB_CONFIG_PATH, write_db_config_file, write_security_config_file
from ...core.database import get_db_connection, restart_db_pool
from ...core.sql_utils import MILITARY_RANK_TITLE_EXPR
from ...services.health_service import build_health_status
from ...core.security import (
    ARGUS_SESSION_COOKIE,
    AuthenticatedUser,
    extract_argus_token,
    require_owner,
    require_permission,
)
from ...services.audit_service import AuditService, log_audit_event
from ...services.camera import camera_service as face_recognition_service
from ...services.pg_event_bus import CHANNEL_SETTINGS_SYNC, broadcast_cluster_event
from ...services.settings_service import settings_service, UnifiedConfigSchema
from ...repositories.kiosk import KioskRepository
from .logs import router as logs_router

router = APIRouter()
router.include_router(logs_router)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
SETTINGS_FILE = os.path.join(DATA_DIR, "site_settings.json")
os.makedirs(DATA_DIR, exist_ok=True)


class AdminPermissions(BaseModel):
    can_view_admin: bool = True
    can_edit_schedule: bool = True
    can_manage_kiosk: bool = True
    can_manage_theming: bool = True
    can_view_kafedra: bool = True
    can_view_journal: bool = True


def resolve_argus_token(token: Optional[str]) -> Optional[str]:
    return resolve_session_cache(token)


def _default_permissions_dict(value: bool = True) -> Dict[str, bool]:
    return default_permissions_dict(value)


def _load_site_settings() -> dict:
    defaults = {
        "site_theme": "light",
        "kiosk_theme": "light",
    }
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                defaults.update(data)
        except Exception:
            pass
    return defaults


def _save_site_settings(data: dict):
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def is_user_admin(username: str) -> bool:
    return is_user_admin_sync(username)


def is_superadmin(username: str) -> bool:
    return is_superadmin_sync(username)


def get_user_permissions(username: str) -> Dict[str, bool]:
    return get_user_permissions_sync(username)


class LoginRequest(BaseModel):
    login: str
    password: str


class LoginResponse(BaseModel):
    success: bool
    is_admin: bool
    is_superadmin: bool
    username: str
    full_name: str = ""
    role: str = "viewer"
    token: str
    message: str
    permissions: AdminPermissions


class AdminUserItem(BaseModel):
    id: Optional[int] = None
    username: str
    full_name: str = ""
    role: str = "admin"
    is_active: bool = True
    has_password: bool = False
    added_by: str
    created_at: str
    updated_at: str = ""
    is_superadmin: bool = False
    permissions: AdminPermissions


class AddAdminRequest(BaseModel):
    username: str
    current_user: str = ""
    full_name: Optional[str] = None
    role: str = "admin"
    password: Optional[str] = None
    is_active: bool = True
    permissions: Optional[AdminPermissions] = None


class UpdatePermissionsRequest(BaseModel):
    current_user: str = ""
    permissions: AdminPermissions
    role: Optional[str] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None


class UpdateUserRequest(BaseModel):
    current_user: str = ""
    full_name: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None
    permissions: Optional[AdminPermissions] = None


class UpdatePasswordRequest(BaseModel):
    current_user: str = ""
    password: str


class SiteSettingsResponse(BaseModel):
    site_theme: str = "light"
    kiosk_theme: str = "light"


class UpdateSiteSettingsRequest(BaseModel):
    site_theme: Optional[str] = None
    kiosk_theme: Optional[str] = None


@router.post("/login", response_model=LoginResponse, summary="Авторизация (PostgreSQL / Active Directory)")
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    username = payload.login.strip()
    password = payload.password.strip()

    if not username or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Введите логин и пароль"
        )

    service = AdminService(conn)
    db_user = await service.get_user_by_username(username)

    if db_user is not None and not db_user.get("is_active", True):
        await log_audit_event(
            conn,
            request=request,
            actor_username=username.lower(),
            actor_role=db_user.get("role", "viewer"),
            action_type="LOGIN_FAILED",
            entity_type="auth",
            entity_id=username.lower(),
            details={"reason": "user_disabled"},
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Учетная запись отключена администратором",
        )

    # 1. Проверка локального пароля из PostgreSQL (public.argus_users)
    is_authenticated = False
    if db_user and db_user.get("password_hash"):
        is_authenticated = verify_password(password, db_user["password_hash"])

    # 2. Если локальный пароль не задан или не совпал — проверка в Active Directory / OpenLDAP / Dev-режиме
    if not is_authenticated:
        is_authenticated = await authenticate_ad(username, password)

    if not is_authenticated:
        await log_audit_event(
            conn,
            request=request,
            actor_username=username.lower(),
            actor_role=db_user["role"] if db_user else "unknown",
            action_type="LOGIN_FAILED",
            entity_type="auth",
            entity_id=username.lower(),
            details={"reason": "invalid_credentials"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный логин или пароль"
        )

    # 3. Определение роли и прав из PostgreSQL + сохранение серверной сессии в PostgreSQL
    if db_user:
        user_role = db_user["role"]
        user_is_super = bool(db_user["is_superadmin"])
        perms_dict = dict(db_user["permissions"])
        user_is_admin = user_role in ("owner", "admin") or any(
            bool(perms_dict.get(k, False)) for k in ADMIN_ROLE_KEYS
        )
        full_name = db_user.get("full_name") or username
    else:
        user_is_super = username.strip().lower() in OWNER_LOGINS
        user_role = "owner" if user_is_super else "viewer"
        user_is_admin = user_is_super
        perms_dict = _default_permissions_dict(user_is_super)
        full_name = username

    token = secrets.token_hex(32)
    await service.remember_session(token, username)
    response.set_cookie(
        ARGUS_SESSION_COOKIE,
        token,
        max_age=7 * 24 * 3600,
        httponly=True,
        samesite="lax",
        path="/",
    )

    await log_audit_event(
        conn,
        request=request,
        actor_username=username.lower(),
        actor_role=user_role,
        action_type="LOGIN_SUCCESS",
        entity_type="auth",
        entity_id=username.lower(),
        details={"is_admin": user_is_admin, "is_superadmin": user_is_super},
    )

    return LoginResponse(
        success=True,
        is_admin=user_is_admin,
        is_superadmin=user_is_super,
        username=username,
        full_name=full_name,
        role=user_role,
        token=token,
        message="Авторизация успешна",
        permissions=AdminPermissions(**perms_dict)
    )


@router.post("/logout", summary="Завершение сессии АРГУС")
async def logout(
    request: Request,
    response: Response,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    tok = extract_argus_token(request)
    service = AdminService(conn)
    actor_name = await service.resolve_session(tok)
    await service.revoke_session(tok)
    if actor_name:
        db_user = await service.get_user_by_username(actor_name)
        await log_audit_event(
            conn,
            request=request,
            actor_username=actor_name.lower(),
            actor_role=db_user["role"] if db_user else "unknown",
            action_type="LOGOUT",
            entity_type="auth",
            entity_id=actor_name.lower(),
        )
    response.delete_cookie(ARGUS_SESSION_COOKIE, path="/")
    response.delete_cookie("journal_session", path="/journal")
    response.delete_cookie("kafedra_session", path="/kafedra/")
    return {"success": True}


@router.get("/me/permissions", summary="Актуальные права текущего пользователя")
async def get_my_permissions(
    request: Request,
    token: Optional[str] = None,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    tok = extract_argus_token(request, token)
    service = AdminService(conn)
    username = await service.resolve_session(tok)
    if not username:
        return {
            "authenticated": False,
            "username": "",
            "full_name": "",
            "role": "viewer",
            "is_admin": False,
            "is_superadmin": False,
            "permissions": _default_permissions_dict(False),
        }

    db_user = await service.get_user_by_username(username)
    if db_user:
        if not db_user.get("is_active", True):
            return {
                "authenticated": False,
                "username": "",
                "full_name": "",
                "role": "viewer",
                "is_admin": False,
                "is_superadmin": False,
                "permissions": _default_permissions_dict(False),
            }
        perms = dict(db_user["permissions"])
        user_is_admin = db_user["role"] in ("owner", "admin") or any(
            bool(perms.get(k, False)) for k in ADMIN_ROLE_KEYS
        )
        return {
            "authenticated": True,
            "username": username,
            "full_name": db_user.get("full_name") or username,
            "role": db_user["role"],
            "is_admin": user_is_admin,
            "is_superadmin": bool(db_user["is_superadmin"]),
            "permissions": perms,
        }

    is_sa = username.strip().lower() in OWNER_LOGINS
    return {
        "authenticated": True,
        "username": username,
        "full_name": username,
        "role": "owner" if is_sa else "viewer",
        "is_admin": is_sa,
        "is_superadmin": is_sa,
        "permissions": _default_permissions_dict(is_sa),
    }


@router.get("/users", response_model=List[AdminUserItem], summary="Список пользователей и прав из PostgreSQL")
async def list_admins(
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    service = AdminService(conn)
    users = await service.list_users()
    return [
        AdminUserItem(
            id=u["id"],
            username=u["username"],
            full_name=u["full_name"],
            role=u["role"],
            is_active=u["is_active"],
            has_password=u["has_password"],
            added_by=u["added_by"],
            created_at=u["created_at"],
            updated_at=u["updated_at"],
            is_superadmin=u["is_superadmin"],
            permissions=AdminPermissions(**u["permissions"]),
        )
        for u in users
    ]


@router.post("/users/add", summary="Создание/обновление пользователя админки в PostgreSQL")
async def add_admin(
    payload: AddAdminRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    target_user = payload.username.strip().lower()
    if not target_user:
        raise HTTPException(status_code=400, detail="Укажите логин")

    service = AdminService(conn)
    perms_dict = payload.permissions.model_dump() if payload.permissions else None
    user_item = await service.upsert_user(
        username=target_user,
        added_by=actor.username,
        full_name=payload.full_name,
        role=payload.role,
        permissions=perms_dict,
        password=payload.password,
        is_active=payload.is_active,
    )
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_UPSERT",
        entity_type="argus_users",
        entity_id=target_user,
        details={"role": user_item["role"], "is_active": user_item["is_active"], "permissions": user_item["permissions"]},
    )
    return {
        "success": True,
        "message": f"Пользователь {target_user} сохранен в PostgreSQL",
        "user": {
            "id": user_item["id"],
            "username": user_item["username"],
            "full_name": user_item["full_name"],
            "role": user_item["role"],
            "is_active": user_item["is_active"],
            "has_password": user_item["has_password"],
            "permissions": user_item["permissions"],
        },
    }


@router.put("/users/{username}", summary="Обновление данных пользователя (роль, ФИО, статус, пароль, права)")
async def update_user(
    username: str,
    payload: UpdateUserRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    u = username.strip().lower()
    service = AdminService(conn)
    existing = await service.get_user_by_username(u)
    if not existing:
        raise HTTPException(status_code=404, detail=f"Пользователь '{u}' не найден")

    next_perms = payload.permissions.model_dump() if payload.permissions else existing["permissions"]
    updated = await service.update_user_permissions(
        username=u,
        permissions=next_perms,
        role=payload.role,
        full_name=payload.full_name,
        is_active=payload.is_active,
    )
    if payload.password and payload.password.strip():
        await service.update_user_password(u, payload.password)
        updated = await service.get_user_by_username(u)

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_UPDATE",
        entity_type="argus_users",
        entity_id=u,
        details={
            "role": updated["role"] if updated else payload.role,
            "is_active": updated["is_active"] if updated else payload.is_active,
            "password_changed": bool(payload.password and payload.password.strip()),
        },
    )
    return {"success": True, "message": f"Данные пользователя {u} обновлены", "user": updated}


@router.put("/users/{username}/permissions", summary="Изменение прав и роли пользователя")
async def update_permissions(
    username: str,
    payload: UpdatePermissionsRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    u = username.strip().lower()
    if is_superadmin(u):
        raise HTTPException(status_code=400, detail="Права владельца системы не подлежат ограничению")

    service = AdminService(conn)
    updated = await service.update_user_permissions(
        username=u,
        permissions=payload.permissions.model_dump(),
        role=payload.role,
        full_name=payload.full_name,
        is_active=payload.is_active,
    )
    if not updated:
        await service.upsert_user(
            username=u,
            added_by=actor.username,
            role=payload.role or "admin",
            permissions=payload.permissions.model_dump(),
        )

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_PERMISSIONS_UPDATE",
        entity_type="argus_users",
        entity_id=u,
        details={"role": payload.role, "permissions": payload.permissions.model_dump()},
    )
    return {"success": True, "message": f"Права пользователя {u} обновлены"}


@router.put("/users/{username}/password", summary="Смена пароля пользователя")
async def update_user_password(
    username: str,
    payload: UpdatePasswordRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    clean_pw = (payload.password or "").strip()
    if len(clean_pw) < 4:
        raise HTTPException(status_code=400, detail="Пароль должен содержать минимум 4 символа")
    service = AdminService(conn)
    ok = await service.update_user_password(username, clean_pw)
    if not ok:
        raise HTTPException(status_code=404, detail=f"Пользователь '{username}' не найден")
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_PASSWORD_CHANGE",
        entity_type="argus_users",
        entity_id=username.strip().lower(),
    )
    return {"success": True, "message": f"Пароль пользователя {username} обновлен"}


@router.delete("/users/{username}", summary="Удаление пользователя / отзыв прав администратора")
async def remove_admin(
    username: str,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    u = username.strip().lower()
    if is_superadmin(u):
        raise HTTPException(status_code=400, detail="Невозможно удалить владельца системы")

    service = AdminService(conn)
    deleted = await service.delete_user(u)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Пользователь {username} не найден или защищен от удаления")

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_DELETE",
        entity_type="argus_users",
        entity_id=u,
    )
    return {"success": True, "message": f"Пользователь {username} удален"}


@router.get("/settings", response_model=SiteSettingsResponse, summary="Текущие настройки тем оформления сайта и табло")
async def get_site_settings(conn: asyncpg.Connection = Depends(get_db_connection)):
    current = _load_site_settings()
    try:
        rows = await conn.fetch(
            "SELECT key, value FROM public.kiosk_settings WHERE key IN ('site_theme', 'kiosk_theme');"
        )
        for r in rows:
            if r["value"] in ("light", "dark"):
                current[r["key"]] = r["value"]
    except Exception:
        pass
    return current


@router.post("/settings", response_model=SiteSettingsResponse, summary="Сохранение настроек тем оформления сайта и табло")
async def update_site_settings(
    payload: UpdateSiteSettingsRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_manage_theming")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    current = _load_site_settings()
    if payload.site_theme in ("light", "dark"):
        current["site_theme"] = payload.site_theme
    if payload.kiosk_theme in ("light", "dark"):
        current["kiosk_theme"] = payload.kiosk_theme
    _save_site_settings(current)

    try:
        for k in ("site_theme", "kiosk_theme"):
            await conn.execute(
                """
                INSERT INTO public.kiosk_settings (key, value)
                VALUES ($1, $2)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
                """,
                k,
                current[k],
            )
    except Exception:
        pass

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="SETTINGS_UPDATE",
        entity_type="site_settings",
        entity_id="themes",
        details=current,
    )

    # Оповещаем все открытые экраны табло через WebSocket + PostgreSQL NOTIFY об изменении темы
    try:
        await broadcast_cluster_event(
            {
                "event": "THEME_CHANGED",
                "kiosk_theme": current["kiosk_theme"],
                "site_theme": current["site_theme"],
                "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            },
            conn=conn,
            channel=CHANNEL_SETTINGS_SYNC,
        )
    except Exception:
        pass

    return current


# =====================================================================
# ЕДИНАЯ КОНФИГУРАЦИЯ ТЕРМИНАЛА И ТАБЛО (public.kiosk_settings)
# =====================================================================

@router.get("/config", summary="Получить полную конфигурацию терминала")
async def get_admin_config(
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin", "can_manage_kiosk")),
    conn: Optional[asyncpg.Connection] = Depends(get_db_connection),
):
    """
    Отдает полный объект конфигурации из public.kiosk_settings.
    При недоступности БД возвращает дефолтные параметры без ошибки 500.
    """
    return await settings_service.get_config(conn=conn)


@router.put("/config", summary="Обновить конфигурацию терминала")
async def update_admin_config(
    payload: Dict[str, Any],
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin", "can_manage_kiosk")),
    conn: Optional[asyncpg.Connection] = Depends(get_db_connection),
):
    """
    Обновляет параметры конфигурации в PostgreSQL и рассылает WebSocket-сообщение
    SETTINGS_UPDATED на все подключенные экраны /display.
    """
    res = await settings_service.update_config(payload, conn=conn)
    if conn is not None:
        await log_audit_event(
            conn,
            request=request,
            actor=actor,
            action_type="CONFIG_UPDATE",
            entity_type="kiosk_settings",
            entity_id="terminal",
            details={"keys": sorted(list(payload.keys()))},
        )
    return res


@router.post("/kiosk/reload", summary="Перезагрузка всех подключенных экранов табло")
async def reload_kiosk_screens(
    request: Request,
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin", "can_manage_kiosk")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Отправляет в WebSocket и шину NOTIFY событие RELOAD_PAGE, при получении которого
    клиенты /display выполняют window.location.reload().
    """
    await broadcast_cluster_event({"event": "RELOAD_PAGE"}, conn=conn, channel=CHANNEL_SETTINGS_SYNC)
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="KIOSK_RELOAD",
        entity_type="kiosk",
        entity_id="screens",
    )
    return {
        "success": True,
        "message": "Команда перезагрузки отправлена на экраны табло",
        "screens_notified": len(face_recognition_service.ws_manager.active_connections),
    }


class SecurityConfigPayload(BaseModel):
    ad_server: str
    ad_domain: str
    initial_admin: str = "admin"
    dev_mode: bool = True
    dev_password: Optional[str] = None


@router.get("/security/config", summary="Параметры безопасности и доменной авторизации")
async def get_security_config(
    actor: AuthenticatedUser = Depends(require_owner),
):
    return {
        "app_env": settings.env_mode,
        "ad_server": settings.ad_server,
        "ad_domain": settings.ad_domain,
        "initial_admin": settings.initial_admin,
        "dev_mode": False if settings.is_prod else settings.dev_mode,
        "dev_password": "" if settings.is_prod else settings.dev_password,
    }


@router.post("/security/config", summary="Сохранение параметров безопасности и доменной авторизации")
async def save_security_config(
    payload: SecurityConfigPayload,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    if settings.is_prod and payload.dev_mode:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="В режиме APP_ENV=prod запрещено включать dev_mode",
        )
    data = {
        "ad_server": payload.ad_server.strip(),
        "ad_domain": payload.ad_domain.strip(),
        "initial_admin": payload.initial_admin.strip(),
        "dev_mode": False if settings.is_prod else payload.dev_mode,
        "dev_password": "" if settings.is_prod else (payload.dev_password or settings.dev_password),
    }
    write_security_config_file(data)
    settings.apply_custom_security_config(respect_env=True)
    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="SECURITY_CONFIG_UPDATE",
        entity_type="security_config",
        entity_id="ad",
        details={"ad_server": data["ad_server"], "ad_domain": data["ad_domain"], "dev_mode": data["dev_mode"]},
    )
    return {"success": True, "message": "Параметры безопасности сохранены"}


@router.get("/monitoring", summary="Сводный мониторинг работы сайта, БД и камеры")
async def get_system_monitoring(
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    """
    Возвращает статус работоспособности всех узлов:
    - База данных PostgreSQL (количество занятий, преподавателей, звонков)
    - Видеосервис и распознавание лиц (статус камеры, модель, эталоны, порог)
    - Статистика терминала (посещения за сегодня, неделю, всего)
    - Последние логи фиксаций в реальном времени
    - Сведения об операционной системе и окружении
    """
    repo = KioskRepository(conn)
    kiosk_stats = await repo.get_stats()

    # База данных
    lessons_count = await conn.fetchval("SELECT count(*) FROM public.nnz_schedule;")
    teachers_count = await conn.fetchval("SELECT count(DISTINCT mid) FROM public.cathedra_personnel WHERE id_pmk IN (1, 2);")
    enrolled_count = await conn.fetchval("SELECT count(*) FROM public.teacher_biometrics WHERE embedding IS NOT NULL;")

    # Камера и AI (если процесс работает в режиме воркера — читаем heartbeat из argus_worker_status)
    worker_row = None
    if not face_recognition_service._running:
        try:
            worker_row = await conn.fetchrow(
                """
                SELECT is_active, is_running, camera_connected, camera_error, camera_source,
                       recognition_threshold, enrolled_teachers_count, active_teacher_id,
                       detector_model, recognizer_model, updated_at
                FROM public.argus_worker_status
                WHERE worker_name = 'vision_worker'
                  AND updated_at >= NOW() - INTERVAL '15 seconds'
                LIMIT 1;
                """
            )
        except Exception:
            worker_row = None

    if worker_row:
        vision_status = {
            "mode": "worker",
            "is_active": bool(worker_row["is_active"]),
            "is_running": bool(worker_row["is_running"]),
            "camera_connected": bool(worker_row["camera_connected"]),
            "camera_error": worker_row["camera_error"],
            "camera_source": worker_row["camera_source"],
            "recognition_threshold": float(worker_row["recognition_threshold"] or 0.48),
            "detector_model": worker_row["detector_model"] or "InsightFace SCRFD",
            "recognizer_model": worker_row["recognizer_model"] or "InsightFace ArcFace",
            "enrolled_teachers_count": int(worker_row["enrolled_teachers_count"] or 0),
            "active_teacher_id": worker_row["active_teacher_id"],
            "ws_active_clients": len(face_recognition_service.ws_manager.active_connections),
        }
    else:
        vision_status = {
            "mode": os.environ.get("VISION_MODE", "worker"),
            "is_active": face_recognition_service.is_active,
            "is_running": face_recognition_service._running,
            "camera_connected": getattr(face_recognition_service, "_camera_connected", False),
            "camera_error": getattr(face_recognition_service, "_last_camera_error", None),
            "camera_source": face_recognition_service.camera_source,
            "recognition_threshold": face_recognition_service.recognition_threshold,
            "detector_model": getattr(face_recognition_service, "detector_model_name", "InsightFace SCRFD (det_10g.onnx)"),
            "recognizer_model": getattr(face_recognition_service, "recognizer_model_name", "InsightFace ArcFace (w600k_r50.onnx)"),
            "enrolled_teachers_count": len(face_recognition_service.known_teachers),
            "active_teacher_id": face_recognition_service._active_teacher_id,
            "ws_active_clients": len(face_recognition_service.ws_manager.active_connections),
        }

    # Последние подходы
    recent_logs = await conn.fetch(f"""
        SELECT DISTINCT ON (kl.id)
            kl.id,
            kl.teacher_id,
            TRIM(CONCAT_WS(' ', p.lastname, p.firstname, p.patronymic)) AS full_name,
            {MILITARY_RANK_TITLE_EXPR} AS military_rank,
            kl.confidence,
            kl.recognized_at
        FROM public.kiosk_recognition_logs kl
        JOIN public.people p ON kl.teacher_id = p.mid
        LEFT JOIN public.cathedra_personnel cp ON p.mid = cp.mid
        LEFT JOIN public.military_rank mr ON mr.id_mil_rank = cp.military_rank
        ORDER BY kl.id DESC, kl.recognized_at DESC
        LIMIT 10;
    """)

    logs_list = []
    for r in recent_logs:
        logs_list.append({
            "id": r["id"],
            "teacher_id": r["teacher_id"],
            "teacher_name": r["full_name"],
            "academic_degree": r["military_rank"],
            "military_rank": r["military_rank"],
            "confidence": round(float(r["confidence"] or 0.0), 3),
            "recognized_at": r["recognized_at"].strftime("%d.%m.%Y %H:%M:%S") if r["recognized_at"] else "",
        })

    return {
        "status": "healthy",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "database": {
            "status": "connected",
            "total_lessons": lessons_count or 0,
            "total_department_teachers": teachers_count or 0,
            "teachers_with_biometrics": enrolled_count or 0,
        },
        "vision": vision_status,
        "kiosk_stats": kiosk_stats,
        "recent_logs": logs_list,
        "system": {
            "os": f"{platform.system()} {platform.release()}",
            "python": sys.version.split()[0],
            "opencv": getattr(cv2, "__version__", "unknown"),
        },
    }


# =====================================================================
# НАСТРОЙКИ ПОДКЛЮЧЕНИЯ К POSTGRESQL И УПРАВЛЕНИЕ ПУЛОМ
# =====================================================================

class DatabaseConfigResponse(BaseModel):
    host: str
    port: int
    db_name: str
    user: str
    password: str = "••••••••"
    is_custom: bool = False


class DatabaseConfigPayload(BaseModel):
    host: str
    port: int = 5432
    db_name: str
    user: str
    password: Optional[str] = None


@router.get("/health-status", summary="Мониторинг состояния служб АРГУС (AD/LDAP, камера/RTSP, СПО, диск, ошибки)")
async def get_admin_health_status(
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await build_health_status(conn)


@router.get("/audit", summary="Журнал аудита действий администраторов")
async def get_audit_log(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    username: Optional[str] = None,
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return await AuditService(conn).query_logs(
        date_from=date_from,
        date_to=date_to,
        username=username,
        action_type=action_type,
        entity_type=entity_type,
        page=max(1, page),
        limit=min(max(10, limit), 200),
    )


@router.get("/database/config", response_model=DatabaseConfigResponse)
async def get_database_config(actor: AuthenticatedUser = Depends(require_owner)):
    """Текущие параметры подключения к PostgreSQL."""
    is_custom = DB_CONFIG_PATH.exists()
    return DatabaseConfigResponse(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        db_name=settings.DB_NAME,
        user=settings.DB_USER,
        password="••••••••",
        is_custom=is_custom,
    )


@router.post("/database/test")
async def test_database_connection(
    payload: DatabaseConfigPayload,
    actor: AuthenticatedUser = Depends(require_owner),
):
    """Тестовое подключение к PostgreSQL с переданными реквизитами."""
    actual_password = payload.password
    if not actual_password or actual_password == "••••••••":
        actual_password = settings.DB_PASSWORD

    try:
        conn = await asyncio.wait_for(
            asyncpg.connect(
                host=payload.host.strip(),
                port=int(payload.port),
                user=payload.user.strip(),
                password=str(actual_password),
                database=payload.db_name.strip(),
                timeout=3.0,
            ),
            timeout=3.5,
        )
        await conn.fetchval("SELECT 1")
        await conn.close()
        return {
            "success": True,
            "message": "Соединение с базой данных успешно установлено",
        }
    except asyncio.TimeoutError:
        return {
            "success": False,
            "detail": "Превышено время ожидания ответа от сервера БД (таймаут 3 сек)",
        }
    except Exception as e:
        err_msg = str(e).strip() or type(e).__name__
        return {
            "success": False,
            "detail": f"Ошибка подключения к БД: {err_msg}",
        }


@router.post("/database/save")
async def save_database_config(
    payload: DatabaseConfigPayload,
    request: Request,
    actor: AuthenticatedUser = Depends(require_owner),
):
    """Сохранение конфигурации БД, перезапуск пула и автозагрузка биометрии."""
    if not payload.host or not payload.db_name or not payload.user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Поля 'Хост', 'Имя базы данных' и 'Пользователь' обязательны для заполнения",
        )

    actual_password = payload.password
    if not actual_password or actual_password == "••••••••":
        actual_password = settings.DB_PASSWORD

    # 1. Проверяем соединение перед сохранением
    try:
        conn = await asyncio.wait_for(
            asyncpg.connect(
                host=payload.host.strip(),
                port=int(payload.port),
                user=payload.user.strip(),
                password=str(actual_password),
                database=payload.db_name.strip(),
                timeout=3.0,
            ),
            timeout=3.5,
        )
        await conn.fetchval("SELECT 1")
        await conn.close()
    except asyncio.TimeoutError:
        return {
            "success": False,
            "detail": "Не удалось подключиться: превышено время ожидания ответа сервера (таймаут 3 сек)",
        }
    except Exception as e:
        err_msg = str(e).strip() or type(e).__name__
        return {
            "success": False,
            "detail": f"Не удалось подключиться с указанными параметрами: {err_msg}",
        }

    # 2. Сохраняем в backend/data/db_config.json
    config_dict = {
        "host": payload.host.strip(),
        "port": int(payload.port),
        "db_name": payload.db_name.strip(),
        "user": payload.user.strip(),
        "password": str(actual_password),
    }
    write_db_config_file(config_dict)

    # 3. Обновляем settings в памяти
    settings.DB_HOST = config_dict["host"]
    settings.DB_PORT = config_dict["port"]
    settings.DB_NAME = config_dict["db_name"]
    settings.DB_USER = config_dict["user"]
    settings.DB_PASSWORD = config_dict["password"]

    # 4. Горячая перезагрузка пула соединений
    try:
        new_pool = await restart_db_pool()
        request.app.state.db_pool = new_pool
    except Exception as e:
        return {
            "success": False,
            "detail": f"Конфигурация сохранена, но возникла ошибка при перезапуске пула: {str(e)}",
        }

    # 5. Автозагрузка биометрии из новой базы данных
    try:
        await face_recognition_service.load_biometrics_from_db(new_pool)
    except Exception as e:
        print(f"Предупреждение: ошибка перезагрузки биометрии после смены БД: {e}")

    try:
        async with new_pool.acquire() as audit_conn:
            await log_audit_event(
                audit_conn,
                request=request,
                actor=actor,
                action_type="DB_CONFIG_UPDATE",
                entity_type="database_config",
                entity_id=config_dict["db_name"],
                details={"host": config_dict["host"], "port": config_dict["port"], "user": config_dict["user"]},
            )
    except Exception:
        pass

    return {
        "success": True,
        "message": "Настройки сохранены. Пул соединений обновлен.",
    }
