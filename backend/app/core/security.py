# backend/app/core/security.py
# -*- coding: utf-8 -*-
from dataclasses import dataclass, field
from typing import Callable, Dict, Optional

import asyncpg
from fastapi import Depends, HTTPException, Request, status

from ..services.admin_service import (
    ADMIN_ROLE_KEYS,
    AdminService,
    PERMISSION_KEYS,
    ROOT_LOGINS,
    default_permissions_dict,
)
from .database import get_db_connection

ARGUS_SESSION_COOKIE = "argus_session"


@dataclass
class AuthenticatedUser:
    username: str
    full_name: str = ""
    role: str = "user"
    is_superadmin: bool = False
    is_admin: bool = False
    is_active: bool = True
    permissions: Dict[str, bool] = field(default_factory=dict)
    ip_address: str = ""

    def has_permission(self, key: str) -> bool:
        if self.is_superadmin or self.role == "root":
            return True
        if not self.is_active:
            return False
        if self.role == "admin":
            return bool(self.permissions.get(key, True))
        return bool(self.permissions.get(key, False))


def extract_argus_token(request: Request) -> Optional[str]:
    cookie_token = request.cookies.get(ARGUS_SESSION_COOKIE)
    if cookie_token:
        return cookie_token.strip()

    header_token = request.headers.get("X-Argus-Token")
    if header_token:
        return header_token.strip()

    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()

    return None


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("X-Forwarded-For", "").strip()
    if fwd:
        return fwd.split(",")[0].strip()[:64]
    real_ip = request.headers.get("X-Real-IP", "").strip()
    if real_ip:
        return real_ip[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return ""


async def resolve_authenticated_user(
    request: Request,
    conn: asyncpg.Connection,
) -> Optional[AuthenticatedUser]:
    token = extract_argus_token(request)
    if not token:
        return None

    service = AdminService(conn)
    username = await service.resolve_session(token)
    if not username:
        return None

    db_user = await service.get_user_by_username(username)
    ip_addr = _client_ip(request)

    if db_user is not None:
        if not db_user.get("is_active", True):
            return AuthenticatedUser(
                username=db_user["username"],
                full_name=db_user.get("full_name") or db_user["username"],
                role=db_user["role"],
                is_superadmin=bool(db_user["is_superadmin"]),
                is_admin=False,
                is_active=False,
                permissions=default_permissions_dict(False),
                ip_address=ip_addr,
            )
        perms = dict(db_user["permissions"])
        is_root = db_user["role"] == "root"
        is_admin = is_root or db_user["role"] == "admin" or any(
            bool(perms.get(k, False)) for k in ADMIN_ROLE_KEYS
        )
        return AuthenticatedUser(
            username=db_user["username"],
            full_name=db_user.get("full_name") or db_user["username"],
            role=db_user["role"],
            is_superadmin=is_root,
            is_admin=is_admin,
            is_active=True,
            permissions=perms,
            ip_address=ip_addr,
        )

    uname = username.strip().lower()
    is_root = uname in ROOT_LOGINS
    return AuthenticatedUser(
        username=uname,
        full_name=uname,
        role="root" if is_root else "user",
        is_superadmin=is_root,
        is_admin=is_root,
        is_active=True,
        permissions=default_permissions_dict(is_root),
        ip_address=ip_addr,
    )


async def get_current_user(
    request: Request,
    conn: asyncpg.Connection = Depends(get_db_connection),
) -> AuthenticatedUser:
    user = await resolve_authenticated_user(request, conn)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Требуется авторизация (действительная серверная сессия)",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Учетная запись отключена администратором",
        )
    return user


async def get_optional_user(
    request: Request,
    conn: asyncpg.Connection = Depends(get_db_connection),
) -> Optional[AuthenticatedUser]:
    user = await resolve_authenticated_user(request, conn)
    if user and not user.is_active:
        return None
    return user


def require_auth(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return user


def require_root(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    if not (user.is_superadmin or user.role == "root"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Только главный администратор (root) может выполнять эту операцию",
        )
    return user


# Совместимый алиас для существующих роутов
require_owner = require_root


def require_user_manager(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    if user.role in ("root", "admin") or user.has_permission("tab_security"):
        return user
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Недостаточно прав для управления пользователями",
    )


def require_permission(*perm_keys: str) -> Callable[..., AuthenticatedUser]:
    async def _dependency(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
        if user.is_superadmin or user.role == "root":
            return user
        if any(user.has_permission(k) for k in perm_keys):
            return user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Недостаточно прав для операции (требуется: {', '.join(perm_keys)})",
        )

    return _dependency
