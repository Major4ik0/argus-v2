# backend/app/services/admin_service.py
# -*- coding: utf-8 -*-
import hashlib
import hmac
import json
import os
import secrets
import threading
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import asyncpg

from ..core.config import settings

# Защищенные логины владельцев системы (нельзя удалить или лишить прав owner)
OWNER_LOGINS = {
    "24-zhuravlev.a.d",
    getattr(settings, "initial_admin", "admin").lower(),
    "admin",
}

# Обратная совместимость со старыми импортами
SUPERADMINS = OWNER_LOGINS

VALID_ROLES = ("owner", "admin", "editor", "viewer")

PERMISSION_KEYS = (
    "can_view_admin",
    "can_edit_schedule",
    "can_manage_kiosk",
    "can_manage_theming",
    "can_view_kafedra",
    "can_view_journal",
)

ADMIN_ROLE_KEYS = (
    "can_view_admin",
    "can_edit_schedule",
    "can_manage_kiosk",
    "can_manage_theming",
)

ROLE_DEFAULT_PERMISSIONS: Dict[str, Dict[str, bool]] = {
    "owner": {k: True for k in PERMISSION_KEYS},
    "admin": {k: True for k in PERMISSION_KEYS},
    "editor": {
        "can_view_admin": False,
        "can_edit_schedule": True,
        "can_manage_kiosk": False,
        "can_manage_theming": False,
        "can_view_kafedra": True,
        "can_view_journal": True,
    },
    "viewer": {k: False for k in PERMISSION_KEYS},
}

_PBKDF2_ITERATIONS = 120_000
_CACHE_LOCK = threading.RLock()
_USERS_CACHE: Dict[str, Dict[str, Any]] = {}
_SESSIONS_CACHE: Dict[str, Dict[str, Any]] = {}


def default_permissions_dict(value: bool = True) -> Dict[str, bool]:
    return {k: value for k in PERMISSION_KEYS}


def normalize_role(role: Optional[str], fallback: str = "editor") -> str:
    if not role:
        return fallback
    r = str(role).strip().lower()
    return r if r in VALID_ROLES else fallback


def normalize_permissions(
    perms: Any,
    role: str = "admin",
) -> Dict[str, bool]:
    if role == "owner":
        return default_permissions_dict(True)
    base = dict(ROLE_DEFAULT_PERMISSIONS.get(role, ROLE_DEFAULT_PERMISSIONS["admin"]))
    if isinstance(perms, str):
        try:
            perms = json.loads(perms)
        except Exception:
            perms = {}
    if isinstance(perms, dict):
        for k in PERMISSION_KEYS:
            if k in perms:
                base[k] = bool(perms[k])
    return base


def hash_password(password: str) -> str:
    """Хэширование пароля алгоритмом PBKDF2-HMAC-SHA256 без внешних библиотек."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        _PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    """Проверка пароля по PBKDF2-хэшу."""
    if not password or not stored_hash:
        return False
    try:
        parts = stored_hash.split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False
        iterations = int(parts[1])
        salt = parts[2]
        expected_hex = parts[3]
        dk = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations,
        )
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _row_to_user_dict(row: asyncpg.Record) -> Dict[str, Any]:
    uname = str(row["username"]).strip().lower()
    role = normalize_role(row.get("role"), fallback="owner" if uname in OWNER_LOGINS else "admin")
    perms = normalize_permissions(row.get("permissions"), role=role)
    created_at = row.get("created_at")
    updated_at = row.get("updated_at")
    return {
        "id": row["id"],
        "username": uname,
        "full_name": row.get("full_name") or "",
        "role": role,
        "is_active": bool(row.get("is_active", True)),
        "is_superadmin": role == "owner" or uname in OWNER_LOGINS,
        "has_password": bool(row.get("password_hash")),
        "password_hash": row.get("password_hash"),
        "added_by": row.get("added_by") or "Система",
        "created_at": created_at.strftime("%Y-%m-%d %H:%M") if created_at else "",
        "updated_at": updated_at.strftime("%Y-%m-%d %H:%M") if updated_at else "",
        "permissions": perms,
    }


def _update_user_cache_entry(user_dict: Dict[str, Any]) -> None:
    with _CACHE_LOCK:
        _USERS_CACHE[user_dict["username"].lower()] = user_dict


def _remove_user_cache_entry(username: str) -> None:
    with _CACHE_LOCK:
        _USERS_CACHE.pop(username.strip().lower(), None)


def get_cached_user(username: str) -> Optional[Dict[str, Any]]:
    if not username:
        return None
    with _CACHE_LOCK:
        return _USERS_CACHE.get(username.strip().lower())


def is_superadmin_sync(username: str) -> bool:
    u = (username or "").strip().lower()
    if u in OWNER_LOGINS:
        return True
    cached = get_cached_user(u)
    return bool(cached and cached.get("is_active", True) and cached.get("role") == "owner")


def is_user_admin_sync(username: str) -> bool:
    u = (username or "").strip().lower()
    if not u:
        return False
    cached = get_cached_user(u)
    if cached:
        if not cached.get("is_active", True):
            return False
        if cached.get("role") in ("owner", "admin"):
            return True
        perms = cached.get("permissions") or {}
        return any(bool(perms.get(k, False)) for k in ADMIN_ROLE_KEYS)
    return u in OWNER_LOGINS


def get_user_permissions_sync(username: str) -> Dict[str, bool]:
    u = (username or "").strip().lower()
    if not u:
        return default_permissions_dict(False)
    cached = get_cached_user(u)
    if cached:
        if not cached.get("is_active", True):
            return default_permissions_dict(False)
        if cached.get("role") == "owner" or u in OWNER_LOGINS:
            return default_permissions_dict(True)
        return normalize_permissions(cached.get("permissions"), role=cached.get("role", "admin"))
    if u in OWNER_LOGINS:
        return default_permissions_dict(True)
    return default_permissions_dict(False)


def remember_session_cache(token: str, username: str, expires_at: datetime) -> None:
    if not token or not username:
        return
    with _CACHE_LOCK:
        _SESSIONS_CACHE[token_digest(token)] = {
            "username": username.strip(),
            "expires_at": expires_at,
        }


def resolve_session_cache(token: Optional[str]) -> Optional[str]:
    if not token or token in ("guest_session", "dev_token"):
        return None
    digest = token_digest(token)
    with _CACHE_LOCK:
        entry = _SESSIONS_CACHE.get(digest)
        if not entry:
            return None
        exp = entry.get("expires_at")
        if exp and exp <= datetime.now(timezone.utc):
            _SESSIONS_CACHE.pop(digest, None)
            return None
        return entry.get("username")


def revoke_session_cache(token: Optional[str]) -> None:
    if not token:
        return
    with _CACHE_LOCK:
        _SESSIONS_CACHE.pop(token_digest(token), None)


async def sync_auth_cache(conn: asyncpg.Connection) -> None:
    """Синхронизирует in-memory кэш пользователей и активных сессий с PostgreSQL."""
    rows = await conn.fetch(
        """
        SELECT id, username, password_hash, full_name, role, permissions,
               is_active, added_by, created_at, updated_at
        FROM public.argus_users;
        """
    )
    sess_rows = await conn.fetch(
        """
        SELECT token_hash, username, expires_at
        FROM public.argus_sessions
        WHERE expires_at > NOW();
        """
    )
    new_users: Dict[str, Dict[str, Any]] = {}
    for r in rows:
        u = _row_to_user_dict(r)
        new_users[u["username"]] = u

    new_sessions: Dict[str, Dict[str, Any]] = {}
    for s in sess_rows:
        new_sessions[s["token_hash"]] = {
            "username": s["username"],
            "expires_at": s["expires_at"],
        }

    with _CACHE_LOCK:
        _USERS_CACHE.clear()
        _USERS_CACHE.update(new_users)
        _SESSIONS_CACHE.clear()
        _SESSIONS_CACHE.update(new_sessions)


class AdminService:
    """Сервис управления пользователями и сессиями админки в PostgreSQL (public.argus_users)."""

    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    async def init_tables_and_seed(self) -> None:
        """
        Безопасная миграция таблиц пользователей и сессий без удаления/перезаписи данных.
        Начальные owner-учетки создаются через INSERT ... ON CONFLICT DO NOTHING.
        """
        ddl = """
        CREATE TABLE IF NOT EXISTS public.argus_users (
            id SERIAL PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            password_hash TEXT,
            full_name VARCHAR(255) NOT NULL DEFAULT '',
            role VARCHAR(32) NOT NULL DEFAULT 'editor',
            permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            added_by VARCHAR(100) NOT NULL DEFAULT 'Система',
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_argus_users_username_lower
            ON public.argus_users (LOWER(username));

        CREATE TABLE IF NOT EXISTS public.argus_sessions (
            token_hash VARCHAR(64) PRIMARY KEY,
            username VARCHAR(100) NOT NULL,
            expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS public.argus_audit_log (
            id BIGSERIAL PRIMARY KEY,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            actor_username VARCHAR(100) NOT NULL DEFAULT 'anonymous',
            actor_role VARCHAR(32) NOT NULL DEFAULT 'guest',
            ip_address VARCHAR(64) NOT NULL DEFAULT '',
            action_type VARCHAR(64) NOT NULL,
            entity_type VARCHAR(64) NOT NULL,
            entity_id VARCHAR(128) NOT NULL DEFAULT '',
            details_json JSONB NOT NULL DEFAULT '{}'::jsonb
        );

        CREATE INDEX IF NOT EXISTS idx_argus_audit_created_at
            ON public.argus_audit_log (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_actor
            ON public.argus_audit_log (actor_username);
        CREATE INDEX IF NOT EXISTS idx_argus_audit_action
            ON public.argus_audit_log (action_type);
        """
        await self.conn.execute(ddl)

        # Однократный безопасный перенос записей из legacy-таблицы argus_admins, если она была
        has_legacy_table = await self.conn.fetchval(
            "SELECT to_regclass('public.argus_admins') IS NOT NULL;"
        )
        if has_legacy_table:
            legacy_rows = await self.conn.fetch(
                "SELECT username, added_by, created_at FROM public.argus_admins;"
            )
            full_perms = json.dumps(default_permissions_dict(True))
            for lr in legacy_rows:
                uname = str(lr["username"]).strip().lower()
                if uname:
                    await self.conn.execute(
                        """
                        INSERT INTO public.argus_users (
                            username, full_name, role, permissions, is_active, added_by, created_at
                        ) VALUES ($1, $2, 'admin', $3::jsonb, TRUE, $4, COALESCE($5, NOW()))
                        ON CONFLICT (username) DO NOTHING;
                        """,
                        uname,
                        uname,
                        full_perms,
                        lr.get("added_by") or "Миграция",
                        lr.get("created_at"),
                    )

        # Однократный безопасный перенос записей из legacy-файла data/admins.json, если есть
        legacy_json_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)), "data", "admins.json"
        )
        if os.path.exists(legacy_json_path):
            try:
                with open(legacy_json_path, "r", encoding="utf-8") as f:
                    raw_admins = json.load(f)
                if isinstance(raw_admins, list):
                    for item in raw_admins:
                        if not isinstance(item, dict):
                            continue
                        uname = str(item.get("username", "")).strip().lower()
                        if not uname:
                            continue
                        role = "owner" if uname in OWNER_LOGINS else "admin"
                        perms = normalize_permissions(item.get("permissions"), role=role)
                        await self.conn.execute(
                            """
                            INSERT INTO public.argus_users (
                                username, full_name, role, permissions, is_active, added_by
                            ) VALUES ($1, $2, $3, $4::jsonb, TRUE, $5)
                            ON CONFLICT (username) DO NOTHING;
                            """,
                            uname,
                            str(item.get("full_name") or uname),
                            role,
                            json.dumps(perms),
                            str(item.get("added_by") or "Миграция"),
                        )
            except Exception:
                pass

        # Создание начальных суперпользователей (Owner) ТОЛЬКО если такого логина ещё нет
        owner_perms_json = json.dumps(default_permissions_dict(True))
        initial_owners = sorted({
            "admin",
            "24-zhuravlev.a.d",
            getattr(settings, "initial_admin", "admin").strip().lower(),
        })
        if getattr(settings, "is_prod", False):
            init_pw = getattr(settings, "ADMIN_INITIAL_PASSWORD", "") or ""
            initial_pw_hash = hash_password(init_pw) if init_pw else None
        else:
            dev_pass = getattr(settings, "dev_password", "") or ""
            initial_pw_hash = hash_password(dev_pass) if dev_pass else None

        for owner_login in initial_owners:
            if not owner_login:
                continue
            await self.conn.execute(
                """
                INSERT INTO public.argus_users (
                    username, password_hash, full_name, role, permissions, is_active, added_by
                ) VALUES ($1, $2, $3, 'owner', $4::jsonb, TRUE, 'Система')
                ON CONFLICT (username) DO NOTHING;
                """,
                owner_login,
                initial_pw_hash,
                f"Владелец ({owner_login})",
                owner_perms_json,
            )

        await sync_auth_cache(self.conn)

    async def get_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        u = (username or "").strip().lower()
        if not u:
            return None
        row = await self.conn.fetchrow(
            """
            SELECT id, username, password_hash, full_name, role, permissions,
                   is_active, added_by, created_at, updated_at
            FROM public.argus_users
            WHERE LOWER(username) = $1
            LIMIT 1;
            """,
            u,
        )
        if not row:
            return None
        user_dict = _row_to_user_dict(row)
        _update_user_cache_entry(user_dict)
        return user_dict

    async def list_users(self) -> List[Dict[str, Any]]:
        rows = await self.conn.fetch(
            """
            SELECT id, username, password_hash, full_name, role, permissions,
                   is_active, added_by, created_at, updated_at
            FROM public.argus_users
            ORDER BY
                CASE WHEN role = 'owner' THEN 0 WHEN role = 'admin' THEN 1 ELSE 2 END,
                created_at ASC,
                id ASC;
            """
        )
        users = [_row_to_user_dict(r) for r in rows]
        with _CACHE_LOCK:
            _USERS_CACHE.clear()
            for u in users:
                _USERS_CACHE[u["username"]] = u
        return users

    async def upsert_user(
        self,
        username: str,
        added_by: str,
        full_name: Optional[str] = None,
        role: str = "admin",
        permissions: Optional[Dict[str, bool]] = None,
        password: Optional[str] = None,
        is_active: bool = True,
    ) -> Dict[str, Any]:
        u = username.strip().lower()
        clean_role = "owner" if u in OWNER_LOGINS else normalize_role(role, fallback="admin")
        clean_perms = normalize_permissions(permissions, role=clean_role)
        clean_full_name = (full_name or "").strip() or u
        pw_hash = hash_password(password.strip()) if password and password.strip() else None

        existing = await self.get_user_by_username(u)
        if existing:
            next_pw_hash = pw_hash if pw_hash is not None else existing.get("password_hash")
            next_full_name = (full_name or "").strip() if full_name is not None else existing.get("full_name", u)
            row = await self.conn.fetchrow(
                """
                UPDATE public.argus_users
                SET full_name = $2,
                    role = $3,
                    permissions = $4::jsonb,
                    is_active = $5,
                    password_hash = $6,
                    updated_at = NOW()
                WHERE LOWER(username) = $1
                RETURNING id, username, password_hash, full_name, role, permissions,
                          is_active, added_by, created_at, updated_at;
                """,
                u,
                next_full_name,
                clean_role,
                json.dumps(clean_perms),
                is_active if u not in OWNER_LOGINS else True,
                next_pw_hash,
            )
        else:
            row = await self.conn.fetchrow(
                """
                INSERT INTO public.argus_users (
                    username, password_hash, full_name, role, permissions, is_active, added_by
                ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
                RETURNING id, username, password_hash, full_name, role, permissions,
                          is_active, added_by, created_at, updated_at;
                """,
                u,
                pw_hash,
                clean_full_name,
                clean_role,
                json.dumps(clean_perms),
                is_active if u not in OWNER_LOGINS else True,
                added_by or "Система",
            )
        user_dict = _row_to_user_dict(row)
        _update_user_cache_entry(user_dict)
        return user_dict

    async def update_user_permissions(
        self,
        username: str,
        permissions: Dict[str, bool],
        role: Optional[str] = None,
        full_name: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> Optional[Dict[str, Any]]:
        u = username.strip().lower()
        existing = await self.get_user_by_username(u)
        if not existing:
            return None

        next_role = existing["role"]
        if role is not None and u not in OWNER_LOGINS:
            next_role = normalize_role(role, fallback=existing["role"])
        next_perms = normalize_permissions(permissions, role=next_role)
        next_name = full_name.strip() if full_name is not None else existing["full_name"]
        next_active = existing["is_active"] if (is_active is None or u in OWNER_LOGINS) else bool(is_active)

        row = await self.conn.fetchrow(
            """
            UPDATE public.argus_users
            SET role = $2,
                permissions = $3::jsonb,
                full_name = $4,
                is_active = $5,
                updated_at = NOW()
            WHERE LOWER(username) = $1
            RETURNING id, username, password_hash, full_name, role, permissions,
                      is_active, added_by, created_at, updated_at;
            """,
            u,
            next_role,
            json.dumps(next_perms),
            next_name,
            next_active,
        )
        if not row:
            return None
        user_dict = _row_to_user_dict(row)
        _update_user_cache_entry(user_dict)
        return user_dict

    async def update_user_password(self, username: str, new_password: str) -> bool:
        u = username.strip().lower()
        pw_hash = hash_password(new_password.strip())
        res = await self.conn.execute(
            """
            UPDATE public.argus_users
            SET password_hash = $2,
                updated_at = NOW()
            WHERE LOWER(username) = $1;
            """,
            u,
            pw_hash,
        )
        if res == "UPDATE 1":
            await self.get_user_by_username(u)
            return True
        return False

    async def delete_user(self, username: str) -> bool:
        u = username.strip().lower()
        if u in OWNER_LOGINS:
            return False
        existing = await self.get_user_by_username(u)
        if existing and existing.get("role") == "owner":
            owners_count = await self.conn.fetchval(
                "SELECT COUNT(*) FROM public.argus_users WHERE role = 'owner' AND is_active = TRUE;"
            )
            if (owners_count or 0) <= 1:
                return False
        res = await self.conn.execute(
            "DELETE FROM public.argus_users WHERE LOWER(username) = $1;",
            u,
        )
        if res == "DELETE 1":
            _remove_user_cache_entry(u)
            return True
        return False

    async def remember_session(self, token: str, username: str, ttl_hours: int = 24 * 7) -> None:
        clean_user = username.strip()
        if not token or not clean_user:
            return
        expires_at = datetime.now(timezone.utc) + timedelta(hours=ttl_hours)
        digest = token_digest(token)
        await self.conn.execute("DELETE FROM public.argus_sessions WHERE expires_at <= NOW();")
        await self.conn.execute(
            """
            INSERT INTO public.argus_sessions (token_hash, username, expires_at)
            VALUES ($1, $2, $3)
            ON CONFLICT (token_hash) DO UPDATE
            SET username = EXCLUDED.username,
                expires_at = EXCLUDED.expires_at;
            """,
            digest,
            clean_user,
            expires_at,
        )
        remember_session_cache(token, clean_user, expires_at)

    async def resolve_session(self, token: Optional[str]) -> Optional[str]:
        if not token or token in ("guest_session", "dev_token"):
            return None
        cached = resolve_session_cache(token)
        if cached:
            return cached
        digest = token_digest(token)
        row = await self.conn.fetchrow(
            "SELECT username, expires_at FROM public.argus_sessions WHERE token_hash = $1;",
            digest,
        )
        if not row:
            return None
        if row["expires_at"] <= datetime.now(timezone.utc):
            await self.conn.execute("DELETE FROM public.argus_sessions WHERE token_hash = $1;", digest)
            return None
        remember_session_cache(token, row["username"], row["expires_at"])
        return str(row["username"]).strip() or None

    async def revoke_session(self, token: Optional[str]) -> None:
        if not token:
            return
        revoke_session_cache(token)
        await self.conn.execute(
            "DELETE FROM public.argus_sessions WHERE token_hash = $1;",
            token_digest(token),
        )
