# backend/app/api/v1/admin.py
# -*- coding: utf-8 -*-
import hashlib
import os
import sys
import json
import asyncio
import secrets
import platform
from typing import List, Dict, Any, Literal, Optional
from datetime import date, datetime, timedelta, timezone
import cv2
import asyncpg
from fastapi import APIRouter, HTTPException, Depends, status, Header, Query, Request, Response
from pydantic import BaseModel, SecretStr

from ...core.time_format import iso_timestamp, utc_now
from ...services.browser_access import limit_login
from ...services.ad_auth import authenticate_ad_with_profile, _extract_short_username
from ...services.admin_service import (
    AdminService,
    UserConflictError,
    ADMIN_ROLE_KEYS,
    OWNER_LOGINS,
    PERMISSION_KEYS,
    ROOT_LOGINS,
    SUPERADMINS,
    default_permissions_dict,
    get_user_permissions_sync,
    is_superadmin_sync,
    is_user_admin_sync,
    normalize_role,
    resolve_session_cache,
)
from ...core.config import (
    settings, DB_CONFIG_PATH, _write_json_file, write_db_config_file, write_security_config_file,
)
from ...core import database as db_module
from ...core.database import SchemaNotReady, db_connection, get_db_connection, validate_service_schema
from ...core.sql_utils import MILITARY_RANK_TITLE_EXPR
from ...services.health_service import build_health_status, get_server_disk_status
from ...services.resource_monitor import resource_monitor
from ...services.protected_config import (
    CONFIG_LOCK, approve_config, authorize_config_write, connection_options, record_config_result, test_postgres, validated_config, verify_config_actor,
)
from ...core.security import (
    ARGUS_SESSION_COOKIE,
    AuthenticatedUser,
    extract_argus_token,
    get_current_user,
    require_admin_tab,
    require_owner,
    require_permission,
    require_root,
    require_user_manager,
)
from ...services.audit_service import AuditService, log_audit_event
from ...services.camera import camera_service as face_recognition_service
from ...services.pg_event_bus import CHANNEL_SETTINGS_SYNC, broadcast_cluster_event
from ...services.session_manager import client_platform, peer_ip
from ...services.network_policy import address_of, policy, read_rules, refresh_lock
from ...services.settings_service import settings_service, UnifiedConfigSchema
from ...repositories.kiosk import KioskRepository
from .logs import router as logs_router
from .live_access import router as live_access_router
from .access_control import router as access_control_router
from .sessions import router as sessions_router
from .network import router as network_router

router = APIRouter()
router.include_router(logs_router)
router.include_router(sessions_router, prefix="/sessions")
router.include_router(network_router, prefix="/network")
router.include_router(live_access_router)
router.include_router(access_control_router, prefix="/access-control")

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
SETTINGS_FILE = os.path.join(DATA_DIR, "site_settings.json")
os.makedirs(DATA_DIR, exist_ok=True)


class AdminPermissions(BaseModel):
    can_view_admin: bool = False
    can_edit_schedule: bool = False
    can_manage_kiosk: bool = False
    can_manage_theming: bool = False
    can_view_kafedra: bool = False
    can_view_journal: bool = False
    tab_screen: bool = False
    tab_camera: bool = False
    tab_schedule: bool = False
    tab_tables: bool = False
    tab_sync: bool = False
    tab_monitoring: bool = False
    tab_logs: bool = False
    tab_audit: bool = False
    tab_security: bool = False
    tab_sessions: bool = False
    can_manage_sessions: bool = False
    tab_network: bool = False
    can_manage_network: bool = False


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
    role: str = "user"
    message: str
    permissions: AdminPermissions
    missed_errors_count: int = 0
    missed_errors: List[Dict[str, Any]] = []


class AdminUserItem(BaseModel):
    id: Optional[int] = None
    username: str
    full_name: str = ""
    role: str = "user"
    is_active: bool = True
    added_by: str
    created_at: str
    updated_at: str = ""
    is_superadmin: bool = False
    permissions: AdminPermissions
    custom_permissions: Optional[AdminPermissions] = None

    tavern_access: Optional[bool] = None


class TavernAccessUpdate(BaseModel):
    username: str
    enabled: bool


class AddAdminRequest(BaseModel):
    create_only: bool = False
    username: str
    full_name: Optional[str] = None
    role: str = "user"
    is_active: bool = True
    permissions: Optional[AdminPermissions] = None
    custom_permissions: Optional[AdminPermissions] = None
    root_code: Optional[str] = None


class UpdatePermissionsRequest(BaseModel):
    reset_overrides: bool = False
    permission_patch: Optional[AdminPermissions] = None
    permissions: Optional[AdminPermissions] = None
    custom_permissions: Optional[AdminPermissions] = None
    role: Optional[str] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None
    root_code: Optional[str] = None


class UpdateUserRequest(BaseModel):
    expected_updated_at: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    permissions: Optional[AdminPermissions] = None
    custom_permissions: Optional[AdminPermissions] = None
    root_code: Optional[str] = None


class SiteSettingsResponse(BaseModel):
    site_theme: str = "light"
    kiosk_theme: str = "light"


class UpdateSiteSettingsRequest(BaseModel):
    site_theme: Optional[str] = None
    kiosk_theme: Optional[str] = None


@router.post("/login", response_model=LoginResponse, summary="Авторизация строго через LDAP/Active Directory")
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
):
    raw_login = (payload.login or "").strip()
    password = payload.password
    username = _extract_short_username(raw_login).lower()

    if not raw_login or password is None or password == "":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Введите логин и пароль",
        )

    async with db_connection() as conn:
        await limit_login(conn, peer_ip(request), username)
        db_user = await AdminService(conn).get_user_by_username(username)

        if db_user is not None and not db_user.get("is_active", True):
            await log_audit_event(
                conn,
                request=request,
                actor_username=username,
                actor_role=db_user.get("role", "user"),
                action_type="LOGIN_FAILED",
                entity_type="auth",
                entity_id=username,
                level="warning",
                details={"reason": "user_disabled"},
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Учетная запись отключена администратором",
            )

    # Строгая проверка пароля исключительно через ldap3 (OpenLDAP / Windows Active Directory)
    is_authenticated, ldap_display_name = await authenticate_ad_with_profile(raw_login, password)

    async with db_connection() as conn:
        service = AdminService(conn)
        if not is_authenticated:
            await log_audit_event(
                conn,
                request=request,
                actor_username=username,
                actor_role=db_user["role"] if db_user else "unknown",
                action_type="LOGIN_FAILED",
                entity_type="auth",
                entity_id=username,
                level="error",
                details={"reason": "ldap_invalid_credentials", "ad_server": settings.ad_server, "ad_domain": settings.ad_domain},
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверный доменный логин или пароль",
            )

        # Определение/создание профиля в public.argus_users + фиксация времени входа
        try:
            db_user, prev_seen_at = await service.record_login_and_ensure_user(
                username,
                display_name=ldap_display_name,
            )
        except PermissionError as exc:
            raise HTTPException(403, str(exc)) from exc
        user_role = db_user["role"]
        user_is_root = user_role == "root"
        perms_dict = dict(db_user["permissions"])
        user_is_admin = user_role in ("root", "admin") or any(
            bool(perms_dict.get(k, False)) for k in ADMIN_ROLE_KEYS
        )
        full_name = db_user.get("full_name") or username

        missed_errors: List[Dict[str, Any]] = []
        if user_role in ("root", "admin"):
            missed_errors = await AuditService(conn).query_missed_errors(since=prev_seen_at, limit=15)

        token = secrets.token_hex(32)
        try:
            client_os, client_browser = client_platform(request.headers.get("user-agent", ""))
            await service.remember_session(
                token, username, ip=peer_ip(request), client_os=client_os, client_browser=client_browser,
            )
        except PermissionError as exc:
            raise HTTPException(403, str(exc)) from exc
        response.headers["Cache-Control"] = "no-store"
        response.set_cookie(
            ARGUS_SESSION_COOKIE,
            token,
            max_age=7 * 24 * 3600,
            httponly=True,
            secure=settings.is_prod or request.url.scheme == "https",
            samesite="lax",
            path="/",
        )

        await log_audit_event(
            conn,
            request=request,
            actor_username=username,
            actor_role=user_role,
            action_type="LOGIN_SUCCESS",
            entity_type="auth",
            entity_id=username,
            level="info",
            details={"role": user_role, "is_admin": user_is_admin, "is_root": user_is_root},
        )

    return LoginResponse(
        success=True,
        is_admin=user_is_admin,
        is_superadmin=user_is_root,
        username=username,
        full_name=full_name,
        role=user_role,
        message="Авторизация через домен успешна",
        permissions=AdminPermissions(**perms_dict),
        missed_errors_count=len(missed_errors),
        missed_errors=missed_errors,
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
    response.delete_cookie("argus_tavern", path="/tavern")
    return {"success": True}


@router.get("/me/permissions", summary="Актуальные права текущего пользователя")
async def get_my_permissions(
    request: Request,
    response: Response,
    token: Optional[str] = None,
    include_missed_errors: bool = True,
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    response.headers["Cache-Control"] = "no-store"
    tok = token.strip() if token and token.strip() else extract_argus_token(request)
    service = AdminService(conn)
    username = await service.resolve_session(tok)
    db_user = await service.get_user_by_username(username) if username else None
    if not db_user or not db_user["is_active"]:
        if tok and tok == request.cookies.get(ARGUS_SESSION_COOKIE):
            response.delete_cookie(ARGUS_SESSION_COOKIE, path="/")
            response.delete_cookie("journal_session", path="/journal")
            response.delete_cookie("kafedra_session", path="/kafedra/")
            response.delete_cookie("argus_tavern", path="/tavern")
        return {
            "authenticated": False,
            "username": "",
            "full_name": "",
            "role": "user",
            "is_admin": False,
            "is_superadmin": False,
            "permissions": _default_permissions_dict(False),
            "missed_errors_count": 0,
            "missed_errors": [],
        }
    perms = dict(db_user["permissions"])
    network_blocks = policy.blocked_scopes(address_of(request.scope.get("client")))
    for module, permission in (("journal", "can_view_journal"), ("kafedra", "can_view_kafedra")):
        if module in network_blocks:
            perms[permission] = False
    user_role = db_user["role"]
    user_is_root = user_role == "root"
    user_is_admin = user_role in ("root", "admin") or any(
        bool(perms.get(k, False)) for k in ADMIN_ROLE_KEYS
    )
    missed_errors: List[Dict[str, Any]] = []
    if include_missed_errors and user_role in ("root", "admin"):
        since = db_user.get("last_seen_errors_at") or db_user.get("last_login_at")
        missed_errors = await AuditService(conn).query_missed_errors(since=since, limit=15)
    return {
        "authenticated": True,
        "username": username,
        "full_name": db_user.get("full_name") or username,
        "role": user_role,
        "role_name": db_user.get("role_name"),
        "is_admin": user_is_admin,
        "is_superadmin": user_is_root,
        "network_blocks": sorted(network_blocks),
        "permissions": perms,
        "missed_errors_count": len(missed_errors),
        "missed_errors": missed_errors,
    }


@router.get("/missed-errors", summary="Пропущенные ошибки системы для root/admin")
async def get_missed_errors(
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin", "tab_security")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    if actor.role not in ("root", "admin"):
        return {"count": 0, "items": []}
    service = AdminService(conn)
    db_user = await service.get_user_by_username(actor.username)
    since = (db_user.get("last_seen_errors_at") or db_user.get("last_login_at")) if db_user else None
    items = await AuditService(conn).query_missed_errors(since=since, limit=25)
    return {"count": len(items), "items": items}


@router.post("/missed-errors/ack", summary="Отметить ошибки просмотренными")
async def ack_missed_errors(
    actor: AuthenticatedUser = Depends(require_permission("can_view_admin", "tab_security")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    await AdminService(conn).mark_errors_seen(actor.username)
    return {"success": True}


@router.get("/users/count", summary="Количество учётных записей АРГУС")
async def count_users(
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    return {"count": await conn.fetchval("SELECT count(*) FROM public.argus_users")}


@router.get("/users/page", summary="Страница учётных записей")
async def list_user_page(
    response: Response,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
    q: str = Query("", max_length=100),
    role: str | None = Query(None, pattern=r"^(root|admin|laborant|user|role_[0-9a-f]{24})$"),
    active: bool | None = None,
    source: Literal["ldap", "other"] | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=10, le=100),
    sort: Literal["created", "name", "login", "role", "active", "last_login"] = "created",
    direction: Literal["asc", "desc"] = "desc",
):
    response.headers["Cache-Control"] = "no-store"
    if limit not in (10, 25, 50, 100):
        raise HTTPException(422, "Размер страницы должен быть 10, 25, 50 или 100")
    return await AdminService(conn).list_users_page(
        query=q, role=role, active=active, source=source, page=page, limit=limit,
        sort=sort, direction=direction,
    )


@router.get("/users/detail", summary="Карточка учётной записи")
async def get_user_detail(
    response: Response,
    username: str = Query(..., min_length=1, max_length=100),
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    user = await AdminService(conn).get_user_by_username(username)
    if user is None:
        raise HTTPException(404, "Пользователь не найден")
    response.headers["Cache-Control"] = "no-store"
    user = {key: value for key, value in user.items() if key != "last_seen_errors_at"}
    if actor.role == "root":
        user["tavern_access"] = await conn.fetchval(
            "SELECT tavern_access FROM public.argus_users WHERE id = $1", user["id"],
        )
    return user


@router.get("/users", response_model=List[AdminUserItem], response_model_exclude_unset=True, summary="Список пользователей и прав из PostgreSQL")
async def list_admins(
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    service = AdminService(conn)
    users = await service.list_users()
    grants = None
    if actor.role == "root":
        rows = await conn.fetch("SELECT id FROM public.argus_users WHERE tavern_access;")
        grants = {row["id"] for row in rows}
    return [
        AdminUserItem(
            id=u["id"],
            username=u["username"],
            full_name=u["full_name"],
            role=u["role"],
            is_active=u["is_active"],
            added_by=u["added_by"],
            created_at=u["created_at"],
            updated_at=u["updated_at"],
            is_superadmin=u["is_superadmin"],
            permissions=AdminPermissions(**u["permissions"]),
            custom_permissions=AdminPermissions(**u["custom_permissions"]),
            **({"tavern_access": u["id"] in grants} if grants is not None else {}),
        )
        for u in users
    ]


@router.post("/users/settings", include_in_schema=False, status_code=204)
async def set_tavern_access(
    payload: TavernAccessUpdate,
    request: Request,
    actor: AuthenticatedUser = Depends(require_root),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    updated = await conn.fetchval(
        """
        UPDATE public.argus_users
        SET tavern_access = $2
        WHERE LOWER(username) = $1
        RETURNING id;
        """,
        payload.username.strip().lower(),
        payload.enabled,
    )
    if updated is None:
        raise HTTPException(404, "Пользователь не найден")
    await log_audit_event(conn, request=request, actor=actor, action_type="USER_TAVERN_ACCESS",
                          entity_type="argus_users", entity_id=payload.username.strip().lower(),
                          details={"enabled": payload.enabled})


@router.post("/users/add", summary="Создание/обновление пользователя админки в PostgreSQL")
async def add_admin(
    payload: AddAdminRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    target_user = payload.username.strip().lower()
    if not target_user:
        raise HTTPException(status_code=400, detail="Укажите логин")

    service = AdminService(conn)
    raw_perms = payload.custom_permissions or payload.permissions
    perms_dict = raw_perms.model_dump() if raw_perms else None
    try:
        user_item = await service.upsert_user(
            username=target_user,
            added_by=actor.username,
            full_name=payload.full_name,
            role=payload.role,
            permissions=perms_dict,
            is_active=payload.is_active,
            actor_username=actor.username,
            actor_role=actor.role,
            root_code=payload.root_code,
            create_only=payload.create_only,
        )
    except UserConflictError as exc:
        raise HTTPException(409, str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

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
            "is_superadmin": user_item["is_superadmin"],
            "added_by": user_item["added_by"],
            "created_at": user_item["created_at"],
            "updated_at": user_item["updated_at"],
            "permissions": user_item["permissions"],
            "custom_permissions": user_item["custom_permissions"],
            **(
                {"tavern_access": await conn.fetchval(
                    "SELECT tavern_access FROM public.argus_users WHERE id = $1;", user_item["id"],
                )}
                if actor.role == "root" else {}
            ),
        },
    }


@router.put("/users/{username}", summary="Обновление данных пользователя (роль, ФИО, статус, права)")
async def update_user(
    username: str,
    payload: UpdateUserRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    u = username.strip().lower()
    service = AdminService(conn)

    raw_perms = payload.custom_permissions or payload.permissions
    next_perms = raw_perms.model_dump() if raw_perms else None
    try:
        updated = await service.update_user_permissions(
            username=u,
            permissions=next_perms,
            role=payload.role,
            full_name=payload.full_name,
            is_active=payload.is_active,
            actor_username=actor.username,
            actor_role=actor.role,
            root_code=payload.root_code,
            expected_updated_at=payload.expected_updated_at,
        )
    except UserConflictError as exc:
        raise HTTPException(409, str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    if updated is None:
        raise HTTPException(404, "Пользователь не найден")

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
            "full_name": updated["full_name"] if updated else payload.full_name,
        },
    )
    return {"success": True, "message": f"Данные пользователя {u} обновлены", "user": updated}


@router.put("/users/{username}/permissions", summary="Изменение прав и роли пользователя")
async def update_permissions(
    username: str,
    payload: UpdatePermissionsRequest,
    request: Request,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    u = username.strip().lower()
    raw_perms = payload.custom_permissions or payload.permissions
    patch = payload.permission_patch
    if payload.reset_overrides and (raw_perms is not None or patch is not None or any(
        value is not None for value in (payload.role, payload.full_name, payload.is_active, payload.root_code)
    )):
        raise HTTPException(400, "Сброс индивидуальных настроек должен быть отдельным запросом")
    if patch is not None and (raw_perms is not None or any(
        value is not None for value in (payload.role, payload.full_name, payload.is_active, payload.root_code)
    )):
        raise HTTPException(400, "Частичное изменение прав должно быть отдельным запросом")
    if raw_perms is None and patch is None and not payload.reset_overrides:
        raise HTTPException(status_code=400, detail="Не передан объект прав permissions")
    perms_dump = patch.model_dump(exclude_unset=True) if patch is not None else raw_perms.model_dump() if raw_perms is not None else None

    service = AdminService(conn)
    try:
        updated = await service.update_user_permissions(
            username=u,
            permissions=perms_dump,
            merge_permissions=patch is not None,
            reset_permissions=payload.reset_overrides,
            role=payload.role,
            full_name=payload.full_name,
            is_active=payload.is_active,
            actor_username=actor.username,
            actor_role=actor.role,
            root_code=payload.root_code,
        )
        if not updated:
            if patch is not None or payload.reset_overrides:
                raise HTTPException(404, "Пользователь не найден")
            updated = await service.upsert_user(
                username=u,
                added_by=actor.username,
                role=payload.role or "user",
                permissions=perms_dump,
                actor_username=actor.username,
                actor_role=actor.role,
                root_code=payload.root_code,
            )
    except UserConflictError as exc:
        raise HTTPException(409, str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_PERMISSIONS_UPDATE",
        entity_type="argus_users",
        entity_id=u,
        details={"role": payload.role, "permissions": perms_dump, "reset": payload.reset_overrides},
    )
    return {
        "success": True,
        "message": f"Права пользователя {u} обновлены",
        "user": {
            "username": updated["username"],
            "permissions": updated["permissions"],
            "custom_permissions": updated["custom_permissions"],
            "updated_at": updated["updated_at"],
            "role_permissions": updated["role_permissions"],
            "permission_overrides": updated["permission_overrides"],
        },
    }


@router.delete("/users/{username}", summary="Удаление пользователя / отзыв прав")
async def remove_admin(
    username: str,
    request: Request,
    actor: AuthenticatedUser = Depends(require_user_manager),
    conn: asyncpg.Connection = Depends(get_db_connection),
    expected_updated_at: str | None = None,
    approval_code: str | None = Header(None, alias="X-Argus-Approval"),
):
    u = username.strip().lower()
    service = AdminService(conn)
    try:
        deleted = await service.delete_user(
            u,
            actor_username=actor.username,
            actor_role=actor.role,
            expected_updated_at=expected_updated_at,
            root_code=approval_code,
        )
    except UserConflictError as exc:
        raise HTTPException(409, str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))

    if not deleted:
        raise HTTPException(status_code=404, detail=f"Пользователь {username} не найден")

    await log_audit_event(
        conn,
        request=request,
        actor=actor,
        action_type="USER_DELETE",
        entity_type="argus_users",
        entity_id=u,
        level="warning",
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
                "timestamp": iso_timestamp(utc_now()),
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
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk", "tab_screen", "tab_camera")),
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
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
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
    actor: AuthenticatedUser = Depends(require_permission("can_manage_kiosk")),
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
    verification_password: SecretStr


@router.get("/security/config", summary="Параметры доменной авторизации LDAP/AD")
async def get_security_config(
    actor: AuthenticatedUser = Depends(require_root),
):
    return {
        "app_env": settings.env_mode,
        "ad_server": settings.ad_server,
        "ad_domain": settings.ad_domain,
        "auth_mode": "ldap_only",
    }


@router.post("/security/config", summary="Сохранение параметров доменной авторизации LDAP/AD")
async def save_security_config(
    payload: SecurityConfigPayload,
    actor: AuthenticatedUser = Depends(authorize_config_write),
    approval_code: str | None = Header(None, alias="X-Argus-Approval"),
):
    async with CONFIG_LOCK:
        proposed = validated_config("ldap", payload.model_dump())
        await approve_config(actor, "ldap", proposed, approval_code)
        verified, _ = await authenticate_ad_with_profile(
            actor.username, payload.verification_password.get_secret_value(), proposed,
        )
        if not verified:
            await record_config_result(actor, "ldap", False)
            raise HTTPException(422, "Вход инициатора через предложенный LDAP не подтверждён")
        await verify_config_actor(actor)
        try:
            write_security_config_file({**proposed, "_argus_approved": True})
            settings.apply_custom_security_config(respect_env=True)
        except OSError as error:
            await record_config_result(actor, "ldap", False)
            raise HTTPException(503, "Не удалось сохранить параметры LDAP") from error
        await record_config_result(actor, "ldap", True)
    return {"success": True, "message": "Параметры LDAP/AD сохранены"}


@router.get("/kiosk-clients")
async def get_kiosk_client_count(
    actor: AuthenticatedUser = Depends(require_permission("tab_monitoring", "tab_logs")),
):
    return {"active_clients": len(face_recognition_service.ws_manager.active_connections)}


@router.get("/monitoring", summary="Сводный мониторинг работы сайта, БД и камеры")
async def get_system_monitoring(
    actor: AuthenticatedUser = Depends(require_admin_tab("tab_monitoring", "tab_logs")),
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
            "mode": os.environ.get("VISION_MODE", "embedded"),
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
            "recognized_at": iso_timestamp(r["recognized_at"]),
        })

    return {
        "status": "healthy",
        "timestamp": iso_timestamp(utc_now()),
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


check_monitoring_permission = require_admin_tab("tab_monitoring")


async def authorize_monitoring(request: Request) -> AuthenticatedUser:
    # Each poll checks the current session and permissions. Release the pool
    # connection before awaiting any resource collection.
    async with db_connection() as conn:
        return await check_monitoring_permission(await get_current_user(request, conn))


@router.get("/resource-status", summary="Снимок ресурсов сервера и контейнера")
async def get_admin_resource_status(
    request: Request,
    response: Response,
    actor: AuthenticatedUser = Depends(authorize_monitoring),
):
    response.headers["Cache-Control"] = "no-store"
    return {**await resource_monitor.get(), "version": request.app.version}


@router.get("/health-status", summary="Мониторинг состояния служб АРГУС (AD/LDAP, камера/RTSP, СПО, диск, ошибки)")
async def get_admin_health_status(
    actor: AuthenticatedUser = Depends(authorize_monitoring),
):
    disk_info = await asyncio.to_thread(get_server_disk_status)
    async with db_connection() as conn:
        return await build_health_status(conn, disk_info)


@router.get("/audit", summary="Журнал аудита действий администраторов")
async def get_audit_log(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    username: Optional[str] = None,
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = Query(None, max_length=128),
    level: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    actor: AuthenticatedUser = Depends(require_admin_tab("tab_audit")),
    conn: asyncpg.Connection = Depends(get_db_connection),
):
    try:
        for value in (date_from, date_to):
            if value and value.strip():
                day = date.fromisoformat(value.strip())
                if day in (date.min, date.max):
                    raise ValueError
    except ValueError as exc:
        raise HTTPException(422, "Некорректная дата аудита") from exc
    return await AuditService(conn).query_logs(
        date_from=date_from,
        date_to=date_to,
        username=username,
        action_type=action_type,
        entity_type=entity_type,
        entity_id=entity_id,
        level=level,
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
    config = validated_config("database", payload.model_dump())
    try:
        await test_postgres(config)
    except (OSError, asyncpg.PostgresError, TimeoutError, ValueError):
        return {"success": False, "detail": "Соединение с PostgreSQL не подтверждено"}
    return {"success": True, "message": "Соединение с базой данных успешно установлено"}


@router.post("/database/save")
async def save_database_config(
    payload: DatabaseConfigPayload,
    request: Request,
    actor: AuthenticatedUser = Depends(authorize_config_write),
    approval_code: str | None = Header(None, alias="X-Argus-Approval"),
):
    async with CONFIG_LOCK:
        config = validated_config("database", payload.model_dump())
        await approve_config(actor, "database", config, approval_code)
        candidate = None
        try:
            candidate = await asyncpg.create_pool(
                **connection_options(config), min_size=1, max_size=10, server_settings={"timezone": "UTC"},
            )
            async with candidate.acquire() as conn:
                active = await conn.fetchval(
                    "SELECT is_active AND role = 'root' FROM public.argus_users WHERE lower(username)=$1",
                    actor.username,
                )
                schema_ready = await conn.fetchval("""
                    SELECT bool_and(to_regclass(name) IS NOT NULL AND has_table_privilege(name, privilege))
                    FROM (VALUES
                        ('public.argus_users','SELECT'), ('public.argus_users','INSERT'),
                        ('public.argus_users','UPDATE'), ('public.argus_users','DELETE'),
                        ('public.argus_sessions','SELECT'), ('public.argus_sessions','INSERT'),
                        ('public.argus_sessions','UPDATE'), ('public.argus_sessions','DELETE'),
                        ('public.argus_session_history','SELECT'), ('public.argus_session_history','INSERT'),
                        ('public.argus_session_history','DELETE'),
                        ('public.argus_audit_log','INSERT'), ('public.argus_roles','SELECT'),
                        ('public.argus_game_restrictions','SELECT'), ('public.argus_game_restrictions','UPDATE'),
                        ('public.argus_named_networks','SELECT'),
                        ('public.argus_permission_templates','SELECT'), ('public.argus_system_codes','UPDATE'),
                        ('public.argus_approval_attempts','INSERT'), ('public.kiosk_settings','SELECT'),
                        ('public.nnz_schedule','SELECT')
                    ) required(name, privilege)
                """)
                if not active or not schema_ready:
                    raise ValueError("Target schema or ROOT unavailable")
                await validate_service_schema(conn)
                candidate_rules = await read_rules(conn)
            await verify_config_actor(actor)
            previous = {
                "host": settings.DB_HOST, "port": settings.DB_PORT, "db_name": settings.DB_NAME,
                "user": settings.DB_USER, "password": settings.DB_PASSWORD, "_argus_approved": True,
            }
            _write_json_file(DB_CONFIG_PATH.with_suffix(".previous.json"), previous)
            write_db_config_file({**config, "_argus_approved": True})
        except (OSError, asyncpg.PostgresError, TimeoutError, ValueError, SchemaNotReady) as error:
            if candidate is not None:
                candidate.terminate()
            await record_config_result(actor, "database", False)
            raise HTTPException(422, "Новая БД не прошла проверку. Действующее подключение сохранено") from error
        except (HTTPException, asyncio.CancelledError):
            if candidate is not None:
                candidate.terminate()
            raise

        async with refresh_lock:
            previous_pool = db_module.pool
            settings.apply_custom_db_config(respect_env=True)
            db_module.pool = candidate
            request.app.state.db_pool = candidate
            policy.install(candidate_rules)
        await record_config_result(actor, "database", True)

        listener = getattr(request.app.state, "event_bus_listener", None)
        if listener is not None:
            await listener.stop()
            listener.start()
        if previous_pool:
            try:
                await asyncio.wait_for(previous_pool.close(), timeout=10)
            except TimeoutError:
                previous_pool.terminate()
        try:
            await face_recognition_service.load_biometrics_from_db(candidate)
        except Exception:
            pass
    return {"success": True, "message": "Настройки сохранены. Пул соединений обновлен."}
