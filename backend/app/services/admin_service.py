# backend/app/services/admin_service.py
# -*- coding: utf-8 -*-
import hashlib
import json
import os
import secrets
import threading
from functools import wraps
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import asyncpg

from ..core.time_format import iso_timestamp
from ..services.audit_service import ensure_audit_table

# Гарантированный root по умолчанию
ROOT_LOGINS = {"24-zhuravlev.a.d"}

# Совместимые алиасы на время перехода (вместо owner используются root)
OWNER_LOGINS = ROOT_LOGINS
SUPERADMINS = ROOT_LOGINS

VALID_ROLES = ("root", "admin", "laborant", "user")

LEGACY_ROLE_MAP = {
    "owner": "root",
    "superadmin": "root",
    "editor": "laborant",
    "viewer": "user",
    "guest": "user",
}

TAB_PERMISSION_KEYS = (
    "tab_screen",
    "tab_camera",
    "tab_schedule",
    "tab_tables",
    "tab_sync",
    "tab_monitoring",
    "tab_logs",
    "tab_audit",
    "tab_security",
)

FUNCTIONAL_PERMISSION_KEYS = (
    "can_view_admin",
    "can_edit_schedule",
    "can_manage_kiosk",
    "can_manage_theming",
    "can_view_kafedra",
    "can_view_journal",
)

PERMISSION_KEYS = FUNCTIONAL_PERMISSION_KEYS + TAB_PERMISSION_KEYS

ADMIN_ROLE_KEYS = ("can_view_admin",) + TAB_PERMISSION_KEYS

ROLE_DEFAULT_PERMISSIONS: Dict[str, Dict[str, bool]] = {
    "root": {k: True for k in PERMISSION_KEYS},
    "admin": {k: True for k in PERMISSION_KEYS},
    "laborant": {
        "can_view_admin": False,
        "can_edit_schedule": True,
        "can_manage_kiosk": False,
        "can_manage_theming": False,
        "can_view_kafedra": True,
        "can_view_journal": True,
        "tab_screen": False,
        "tab_camera": False,
        "tab_schedule": False,
        "tab_tables": False,
        "tab_sync": False,
        "tab_monitoring": False,
        "tab_logs": False,
        "tab_audit": False,
        "tab_security": False,
    },
    "user": {k: False for k in PERMISSION_KEYS},
}

_CACHE_LOCK = threading.RLock()
_USERS_CACHE: Dict[str, Dict[str, Any]] = {}
_SESSIONS_CACHE: Dict[str, Dict[str, Any]] = {}


def default_permissions_dict(value: bool = True) -> Dict[str, bool]:
    return {k: value for k in PERMISSION_KEYS}


def normalize_role(role: Optional[str], fallback: str = "user") -> str:
    if not role:
        return fallback
    r = str(role).strip().lower()
    r = LEGACY_ROLE_MAP.get(r, r)
    return r if r in VALID_ROLES else fallback


def normalize_permissions(
    perms: Any,
    role: str = "user",
) -> Dict[str, bool]:
    clean_role = normalize_role(role, fallback="user")
    if clean_role == "root":
        return default_permissions_dict(True)

    base = dict(ROLE_DEFAULT_PERMISSIONS.get(clean_role, ROLE_DEFAULT_PERMISSIONS["user"]))
    if isinstance(perms, str):
        try:
            perms = json.loads(perms)
        except Exception:
            perms = {}
    if isinstance(perms, dict):
        for k in PERMISSION_KEYS:
            if k in perms and perms[k] is not None:
                base[k] = bool(perms[k])

    # Если пользователю открыта хотя бы одна вкладка админ-панели — разрешаем вход в админку
    if any(bool(base.get(tk, False)) for tk in TAB_PERMISSION_KEYS):
        base["can_view_admin"] = True
    return base


def extract_custom_overrides(perms: Any, role: str) -> Dict[str, bool]:
    """Сохраняет явные значения прав в custom_permissions JSONB."""
    return normalize_permissions(perms, role=role)


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _code_digest(raw_code: str) -> str:
    normalized = (raw_code or "").strip().upper()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def _row_to_user_dict(row: asyncpg.Record) -> Dict[str, Any]:
    uname = str(row["username"]).strip().lower()
    fallback_role = "root" if uname in ROOT_LOGINS else "user"
    role = normalize_role(row.get("role"), fallback=fallback_role)
    raw_custom = row.get("custom_permissions")
    if not raw_custom or raw_custom == "{}" or raw_custom == {}:
        raw_custom = row.get("permissions")
    perms = normalize_permissions(raw_custom, role=role)
    created_at = row.get("created_at")
    updated_at = row.get("updated_at")
    last_login_at = row.get("last_login_at")
    last_seen_errors_at = row.get("last_seen_errors_at")
    return {
        "id": row["id"],
        "username": uname,
        "full_name": row.get("full_name") or "",
        "role": role,
        "is_active": bool(row.get("is_active", True)),
        "is_superadmin": role == "root",
        "added_by": row.get("added_by") or "LDAP",
        "created_at": iso_timestamp(created_at),
        "updated_at": iso_timestamp(updated_at),
        "last_login_at": last_login_at,
        "last_seen_errors_at": last_seen_errors_at,
        "permissions": perms,
        "custom_permissions": perms,
    }


def _update_user_cache_entry(user_dict: Dict[str, Any]) -> None:
    with _CACHE_LOCK:
        _USERS_CACHE[user_dict["username"].lower()] = user_dict


def _remove_user_cache_entry(username: str) -> None:
    with _CACHE_LOCK:
        key = username.strip().lower()
        _USERS_CACHE.pop(key, None)
        for digest, entry in list(_SESSIONS_CACHE.items()):
            if entry["username"] == key:
                _SESSIONS_CACHE.pop(digest, None)


def get_cached_user(username: str) -> Optional[Dict[str, Any]]:
    if not username:
        return None
    with _CACHE_LOCK:
        return _USERS_CACHE.get(username.strip().lower())


def is_superadmin_sync(username: str) -> bool:
    u = (username or "").strip().lower()
    cached = get_cached_user(u)
    if cached:
        return bool(cached.get("is_active", True) and cached.get("role") == "root")
    return u in ROOT_LOGINS


def is_user_admin_sync(username: str) -> bool:
    u = (username or "").strip().lower()
    if not u:
        return False
    cached = get_cached_user(u)
    if cached:
        if not cached.get("is_active", True):
            return False
        if cached.get("role") in ("root", "admin"):
            return True
        perms = cached.get("permissions") or {}
        return any(bool(perms.get(k, False)) for k in ADMIN_ROLE_KEYS)
    return u in ROOT_LOGINS


def get_user_permissions_sync(username: str) -> Dict[str, bool]:
    u = (username or "").strip().lower()
    if not u:
        return default_permissions_dict(False)
    cached = get_cached_user(u)
    if cached:
        if not cached.get("is_active", True):
            return default_permissions_dict(False)
        if cached.get("role") == "root":
            return default_permissions_dict(True)
        return normalize_permissions(cached.get("permissions"), role=cached.get("role", "user"))
    if u in ROOT_LOGINS:
        return default_permissions_dict(True)
    return default_permissions_dict(False)


def remember_session_cache(token: str, username: str, expires_at: datetime) -> None:
    if not token or not username:
        return
    with _CACHE_LOCK:
        _SESSIONS_CACHE[token_digest(token)] = {
            "username": username.strip().lower(),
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
        SELECT id, username, full_name, role, permissions, custom_permissions,
               is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at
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
            "username": str(s["username"]).strip().lower(),
            "expires_at": s["expires_at"],
        }

    with _CACHE_LOCK:
        _USERS_CACHE.clear()
        _USERS_CACHE.update(new_users)
        _SESSIONS_CACHE.clear()
        _SESSIONS_CACHE.update(new_sessions)


def serialize_user_mutation(method):
    @wraps(method)
    async def wrapped(self, *args, **kwargs):
        # The last-root invariant spans rows and Uvicorn processes.
        outer_transaction = self.conn.is_in_transaction()
        async with self.conn.transaction():
            await self.conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
            if username := kwargs.get("actor_username"):
                actor = await self.get_user_by_username(username)
                if not actor or not actor["is_active"] or (
                    actor["role"] != "root" and not actor["permissions"].get("tab_security")
                ):
                    raise PermissionError("Недостаточно прав для управления пользователями")
                kwargs["actor_role"] = actor["role"]
            result = await method(self, *args, **kwargs)
        if outer_transaction:
            return result
        if isinstance(result, dict):
            _update_user_cache_entry(result)
        elif result is True:
            _remove_user_cache_entry(args[0] if args else kwargs["username"])
        return result
    return wrapped


class UserConflictError(Exception):
    """The account changed since the administrator opened it."""


USER_SORT_COLUMNS = {
    "created": "created_at",
    "name": 'LOWER(full_name)',
    "login": 'LOWER(username)',
    "role": "display_role",
    "active": "is_active",
    "last_login": "last_login_at",
}


class AdminService:
    """Сервис управления пользователями, ролями (root/admin/laborant/user), кодами и сессиями в PostgreSQL."""

    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    async def init_tables_and_seed(self) -> None:
        """
        Безопасная миграция таблиц public.argus_users, public.argus_sessions,
        public.argus_audit_log и public.argus_system_codes.
        Удаляет встроенного admin и любые локальные пароли (password_hash),
        переносит legacy admins.json в PostgreSQL и гарантирует root для 24-zhuravlev.a.d.
        """
        await ensure_audit_table(self.conn)

        ddl = """
        CREATE TABLE IF NOT EXISTS public.argus_users (
            id SERIAL PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            full_name VARCHAR(255) NOT NULL DEFAULT '',
            role VARCHAR(32) NOT NULL DEFAULT 'user',
            permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
            custom_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            added_by VARCHAR(100) NOT NULL DEFAULT 'Система',
            last_login_at TIMESTAMP WITH TIME ZONE,
            last_seen_errors_at TIMESTAMP WITH TIME ZONE,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        ALTER TABLE public.argus_users
            ADD COLUMN IF NOT EXISTS custom_permissions JSONB NOT NULL DEFAULT '{}'::jsonb;
        ALTER TABLE public.argus_users
            ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE public.argus_users
            ADD COLUMN IF NOT EXISTS last_seen_errors_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE public.argus_users
            ADD COLUMN IF NOT EXISTS tavern_access BOOLEAN NOT NULL DEFAULT FALSE;
        ALTER TABLE public.argus_users
            DROP COLUMN IF EXISTS password_hash;

        CREATE UNIQUE INDEX IF NOT EXISTS idx_argus_users_username_lower
            ON public.argus_users (LOWER(username));

        CREATE TABLE IF NOT EXISTS public.argus_sessions (
            token_hash VARCHAR(64) PRIMARY KEY,
            username VARCHAR(100) NOT NULL,
            expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS public.argus_system_codes (
            id BIGSERIAL PRIMARY KEY,
            code_hash VARCHAR(64) NOT NULL UNIQUE,
            purpose VARCHAR(64) NOT NULL DEFAULT 'grant_root',
            target_username VARCHAR(100),
            created_by VARCHAR(100) NOT NULL DEFAULT 'cli',
            expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
            used_at TIMESTAMP WITH TIME ZONE,
            used_by VARCHAR(100),
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_argus_system_codes_expires
            ON public.argus_system_codes (expires_at);
        """
        await self.conn.execute(ddl)

        # Однократная миграция legacy-таблицы argus_admins, если она была
        has_legacy_table = await self.conn.fetchval(
            "SELECT to_regclass('public.argus_admins') IS NOT NULL;"
        )
        if has_legacy_table:
            legacy_rows = await self.conn.fetch(
                "SELECT username, added_by, created_at FROM public.argus_admins;"
            )
            admin_perms = json.dumps(normalize_permissions({}, role="admin"))
            for lr in legacy_rows:
                uname = str(lr["username"]).strip().lower()
                if uname and uname != "admin":
                    await self.conn.execute(
                        """
                        INSERT INTO public.argus_users (
                            username, full_name, role, permissions, custom_permissions, is_active, added_by, created_at
                        ) VALUES ($1, $2, 'admin', $3::jsonb, $3::jsonb, TRUE, $4, COALESCE($5, NOW()))
                        ON CONFLICT (username) DO NOTHING;
                        """,
                        uname,
                        uname,
                        admin_perms,
                        lr.get("added_by") or "Миграция",
                        lr.get("created_at"),
                    )

        # Однократный перенос legacy data/admins.json в PostgreSQL и отказ от JSON-хранилища пользователей
        legacy_json_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "admins.json"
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
                        if not uname or uname == "admin":
                            continue
                        role = "root" if uname in ROOT_LOGINS else normalize_role(item.get("role"), fallback="admin")
                        perms = normalize_permissions(item.get("permissions"), role=role)
                        perms_json = json.dumps(perms)
                        await self.conn.execute(
                            """
                            INSERT INTO public.argus_users (
                                username, full_name, role, permissions, custom_permissions, is_active, added_by
                            ) VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, TRUE, $5)
                            ON CONFLICT (username) DO NOTHING;
                            """,
                            uname,
                            str(item.get("full_name") or uname),
                            role,
                            perms_json,
                            str(item.get("added_by") or "Миграция"),
                        )
                os.remove(legacy_json_path)
            except Exception:
                pass

        # Полное удаление встроенной учетной записи 'admin' и её сессий
        await self.conn.execute("DELETE FROM public.argus_users WHERE LOWER(username) = 'admin';")
        await self.conn.execute("DELETE FROM public.argus_sessions WHERE LOWER(username) = 'admin';")

        # Миграция старых ролей owner/editor/viewer -> root/laborant/user и заполнение custom_permissions
        await self.conn.execute(
            """
            UPDATE public.argus_users SET role = 'root', updated_at = NOW()
            WHERE LOWER(role) IN ('owner', 'superadmin');
            UPDATE public.argus_users SET role = 'laborant', updated_at = NOW()
            WHERE LOWER(role) = 'editor';
            UPDATE public.argus_users SET role = 'user', updated_at = NOW()
            WHERE LOWER(role) IN ('viewer', 'guest');
            UPDATE public.argus_users
            SET custom_permissions = permissions
            WHERE (custom_permissions IS NULL OR custom_permissions = '{}'::jsonb)
              AND permissions IS NOT NULL AND permissions <> '{}'::jsonb;
            """
        )

        # Гарантированный root-пользователь 24-zhuravlev.a.d
        root_perms_json = json.dumps(default_permissions_dict(True))
        for root_login in sorted(ROOT_LOGINS):
            await self.conn.execute(
                """
                INSERT INTO public.argus_users (
                    username, full_name, role, permissions, custom_permissions, is_active, added_by
                ) VALUES ($1, $2, 'root', $3::jsonb, $3::jsonb, TRUE, 'Система')
                ON CONFLICT (username) DO UPDATE
                SET role = 'root',
                    is_active = TRUE,
                    permissions = $3::jsonb,
                    custom_permissions = $3::jsonb,
                    updated_at = NOW()
                WHERE public.argus_users.role <> 'root' OR public.argus_users.is_active = FALSE;
                """,
                root_login,
                "Журавлев А.Д.",
                root_perms_json,
            )

        await sync_auth_cache(self.conn)

    async def count_active_roots(self) -> int:
        val = await self.conn.fetchval(
            "SELECT COUNT(*) FROM public.argus_users WHERE role = 'root' AND is_active = TRUE;"
        )
        return int(val or 0)

    async def create_root_code(
        self,
        *,
        ttl_seconds: int = 600,
        created_by: str = "cli",
        target_username: Optional[str] = None,
    ) -> Tuple[str, datetime]:
        raw_hex = secrets.token_hex(6).upper()
        plain_code = f"ARGUS-{raw_hex[:4]}-{raw_hex[4:8]}-{raw_hex[8:12]}"
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=max(60, int(ttl_seconds)))
        target = target_username.strip().lower() if target_username and target_username.strip() else None

        await self.conn.execute(
            "DELETE FROM public.argus_system_codes WHERE expires_at < NOW() - INTERVAL '1 day';"
        )
        await self.conn.execute(
            """
            INSERT INTO public.argus_system_codes (
                code_hash, purpose, target_username, created_by, expires_at
            ) VALUES ($1, 'grant_root', $2, $3, $4);
            """,
            _code_digest(plain_code),
            target,
            created_by[:100],
            expires_at,
        )
        return plain_code, expires_at

    async def verify_and_consume_root_code(
        self,
        raw_code: Optional[str],
        *,
        actor_username: str,
        target_username: Optional[str] = None,
    ) -> bool:
        clean_code = (raw_code or "").strip().upper()
        if not clean_code:
            return False
        digest = _code_digest(clean_code)
        clean_target = target_username.strip().lower() if target_username else None

        row = await self.conn.fetchrow(
            """
            UPDATE public.argus_system_codes
            SET used_at = NOW(),
                used_by = $2
            WHERE code_hash = $1
              AND purpose = 'grant_root'
              AND used_at IS NULL
              AND expires_at > NOW()
              AND ($3::varchar IS NULL OR target_username IS NULL OR LOWER(target_username) = $3)
            RETURNING id;
            """,
            digest,
            actor_username[:100],
            clean_target,
        )
        return row is not None

    async def get_user_by_username(self, username: str, *, for_update: bool = False) -> Optional[Dict[str, Any]]:
        u = (username or "").strip().lower()
        if not u:
            return None
        lock = " FOR UPDATE" if for_update else ""
        row = await self.conn.fetchrow(
            f"""
            SELECT id, username, full_name, role, permissions, custom_permissions,
                   is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at
            FROM public.argus_users
            WHERE LOWER(username) = $1
            LIMIT 1{lock};
            """,
            u,
        )
        if not row:
            return None
        user_dict = _row_to_user_dict(row)
        if not self.conn.is_in_transaction():
            _update_user_cache_entry(user_dict)
        return user_dict

    async def record_login_and_ensure_user(
        self,
        username: str,
        *,
        display_name: Optional[str] = None,
    ) -> Tuple[Dict[str, Any], Optional[datetime]]:
        """
        Создает запись доменного пользователя в public.argus_users (по умолчанию роль 'user',
        для 24-zhuravlev.a.d — 'root'), обновляет ФИО из LDAP (если оно не было задано вручную)
        и возвращает (user_dict, prev_seen_errors_at).
        """
        u = (username or "").strip().lower()
        existing = await self.get_user_by_username(u)
        prev_seen: Optional[datetime] = None

        if existing:
            prev_seen = existing.get("last_seen_errors_at") or existing.get("last_login_at")
            ldap_name = (display_name or "").strip()[:255]
            row = await self.conn.fetchrow(
                """
                UPDATE public.argus_users
                SET full_name = CASE
                        WHEN $2 <> '' AND (full_name = '' OR LOWER(full_name) = $1 OR strpos(full_name, 'Владелец (') = 1)
                            THEN $2
                        ELSE COALESCE(NULLIF(full_name, ''), $1)
                    END,
                    last_login_at = NOW(),
                    updated_at = NOW()
                WHERE LOWER(username) = $1 AND is_active
                RETURNING id, username, full_name, role, permissions, custom_permissions,
                          is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at;
                """,
                u,
                ldap_name,
            )
            if row is None:
                raise PermissionError("Учетная запись отключена или удалена")
            user_dict = _row_to_user_dict(row)
            _update_user_cache_entry(user_dict)
            return user_dict, prev_seen

        default_role = "root" if u in ROOT_LOGINS else "user"
        perms = normalize_permissions({}, role=default_role)
        perms_json = json.dumps(perms)
        clean_name = (display_name or "").strip() or u
        row = await self.conn.fetchrow(
            """
            INSERT INTO public.argus_users (
                username, full_name, role, permissions, custom_permissions, is_active, added_by, last_login_at
            ) VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, TRUE, 'LDAP', NOW())
            ON CONFLICT (LOWER(username)) DO UPDATE SET last_login_at = NOW(), updated_at = NOW()
            WHERE argus_users.is_active
            RETURNING id, username, full_name, role, permissions, custom_permissions,
                      is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at;
            """,
            u,
            clean_name[:255],
            default_role,
            perms_json,
        )
        if row is None:
            raise PermissionError("Учетная запись отключена")
        user_dict = _row_to_user_dict(row)
        _update_user_cache_entry(user_dict)
        return user_dict, None

    async def mark_errors_seen(self, username: str) -> None:
        u = (username or "").strip().lower()
        if not u:
            return
        await self.conn.execute(
            """
            UPDATE public.argus_users
            SET last_seen_errors_at = NOW(),
                updated_at = NOW()
            WHERE LOWER(username) = $1;
            """,
            u,
        )
        await self.get_user_by_username(u)

    async def list_users_page(
        self, *, query: str, role: str | None, active: bool | None, source: str | None,
        page: int, limit: int, sort: str, direction: str,
    ) -> dict[str, Any]:
        # Explicit Cyrillic folding keeps substring matches usable on a C-locale
        # PostgreSQL cluster. strpos treats %, _ and backslash literally.
        role_sql = """CASE LOWER(BTRIM(role))
            WHEN 'owner' THEN 'root' WHEN 'superadmin' THEN 'root'
            WHEN 'editor' THEN 'laborant' WHEN 'viewer' THEN 'user'
            WHEN 'root' THEN 'root' WHEN 'admin' THEN 'admin'
            WHEN 'laborant' THEN 'laborant' ELSE 'user' END"""
        where = f"""
            WHERE ($1::text = '' OR
                CASE WHEN lower('Ё') = 'ё' THEN
                    strpos(lower(username), $1) > 0 OR strpos(lower(full_name), $1) > 0
                ELSE
                    strpos(translate(lower(username), $5, $6), $1) > 0 OR
                    strpos(translate(lower(full_name), $5, $6), $1) > 0
                END)
              AND ($2::text IS NULL OR ({role_sql}) = $2)
              AND ($3::boolean IS NULL OR is_active = $3)
              AND ($4::boolean IS NULL OR (added_by = 'LDAP') = $4)
        """
        args = (
            query.strip().lower(), role, active, None if source is None else source == "ldap",
            "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ", "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
        )
        order = USER_SORT_COLUMNS[sort]
        order_direction = "ASC" if direction == "asc" else "DESC"
        async with self.conn.transaction(isolation="repeatable_read", readonly=True):
            total = await self.conn.fetchval(f"SELECT count(*) FROM public.argus_users {where}", *args)
            pages = max(1, (total + limit - 1) // limit)
            page = min(page, pages)
            rows = await self.conn.fetch(
                f"""
                SELECT id, LOWER(username) AS username, full_name, {role_sql} AS display_role,
                       is_active, last_login_at, created_at
                FROM public.argus_users {where}
                ORDER BY {order} {order_direction} NULLS LAST, id {order_direction}
                LIMIT $7 OFFSET $8
                """, *args, limit, (page - 1) * limit,
            )
        items = [dict(row) for row in rows]
        for item in items:
            item["role"] = item.pop("display_role")
        return {
            "items": items,
            "total": total, "total_pages": pages, "page": page, "limit": limit,
        }

    async def list_users(self) -> List[Dict[str, Any]]:
        rows = await self.conn.fetch(
            """
            SELECT id, username, full_name, role, permissions, custom_permissions,
                   is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at
            FROM public.argus_users
            ORDER BY
                CASE role WHEN 'root' THEN 0 WHEN 'admin' THEN 1 WHEN 'laborant' THEN 2 ELSE 3 END,
                created_at ASC,
                id ASC;
            """
        )
        return [_row_to_user_dict(r) for r in rows]

    @serialize_user_mutation
    async def upsert_user(
        self,
        username: str,
        added_by: str,
        *,
        full_name: Optional[str] = None,
        role: str = "user",
        permissions: Optional[Dict[str, bool]] = None,
        is_active: bool = True,
        actor_username: Optional[str] = None,
        actor_role: Optional[str] = None,
        root_code: Optional[str] = None,
        create_only: bool = False,
    ) -> Dict[str, Any]:
        u = username.strip().lower()
        if not u or u == "admin":
            raise ValueError("Недопустимый логин пользователя (встроенная учетная запись 'admin' запрещена)")

        existing = await self.get_user_by_username(u, for_update=True)
        if create_only and existing:
            raise UserConflictError("Учётная запись с таким логином уже существует")
        target_role = normalize_role(role, fallback=(existing["role"] if existing else "user"))
        if u in ROOT_LOGINS:
            target_role = "root"

        actor_u = (actor_username or added_by or "").strip().lower()
        actor_r = normalize_role(actor_role, fallback="user")

        # Ограничения роли admin: не может редактировать root или назначать root
        if existing and existing["role"] == "root" and actor_r != "root":
            raise PermissionError("Только пользователь с ролью root может изменять учетную запись root")
        if target_role == "root" and (not existing or existing["role"] != "root"):
            if actor_r != "root":
                raise PermissionError("Только пользователь с ролью root может назначать роль root")
            ok_code = await self.verify_and_consume_root_code(
                root_code, actor_username=actor_u or "root", target_username=u
            )
            if not ok_code:
                raise PermissionError(
                    "Для назначения роли root требуется действительный одноразовый код подтверждения (python -m app.cli get-root-code)"
                )

        # Защита от самопонижения / деактивации последнего root
        if existing and existing["role"] == "root":
            demoting = target_role != "root"
            deactivating = not bool(is_active)
            if demoting or deactivating:
                if u in ROOT_LOGINS and deactivating:
                    raise PermissionError("Системную учетную запись root нельзя деактивировать")
                active_roots = await self.count_active_roots()
                if active_roots <= 1:
                    raise PermissionError(
                        "Нельзя понизить или отключить единственного активного пользователя root в системе"
                    )

        clean_perms = normalize_permissions(permissions, role=target_role)
        perms_json = json.dumps(clean_perms)
        clean_full_name = (full_name or "").strip() or (existing["full_name"] if existing else u)
        next_active = True if (u in ROOT_LOGINS and target_role == "root") else bool(is_active)

        if existing:
            row = await self.conn.fetchrow(
                """
                UPDATE public.argus_users
                SET full_name = $2,
                    role = $3,
                    permissions = $4::jsonb,
                    custom_permissions = $4::jsonb,
                    is_active = $5,
                    updated_at = clock_timestamp()
                WHERE LOWER(username) = $1
                RETURNING id, username, full_name, role, permissions, custom_permissions,
                          is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at;
                """,
                u,
                clean_full_name,
                target_role,
                perms_json,
                next_active,
            )
        else:
            row = await self.conn.fetchrow(
                """
                INSERT INTO public.argus_users (
                    username, full_name, role, permissions, custom_permissions, is_active, added_by
                ) VALUES ($1, $2, $3, $4::jsonb, $4::jsonb, $5, $6)
                ON CONFLICT (LOWER(username)) DO NOTHING
                RETURNING id, username, full_name, role, permissions, custom_permissions,
                          is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at;
                """,
                u,
                clean_full_name,
                target_role,
                perms_json,
                next_active,
                added_by or "Система",
            )
        if row is None:
            raise UserConflictError("Учётная запись с таким логином уже существует")
        user_dict = _row_to_user_dict(row)
        return user_dict

    @serialize_user_mutation
    async def update_user_permissions(
        self,
        username: str,
        permissions: Optional[Dict[str, bool]],
        *,
        merge_permissions: bool = False,
        role: Optional[str] = None,
        full_name: Optional[str] = None,
        is_active: Optional[bool] = None,
        actor_username: Optional[str] = None,
        actor_role: Optional[str] = None,
        root_code: Optional[str] = None,
        expected_updated_at: str | None = None,
    ) -> Optional[Dict[str, Any]]:
        u = username.strip().lower()
        existing = await self.get_user_by_username(u, for_update=True)
        if not existing:
            return None

        if expected_updated_at is not None and existing["updated_at"] != expected_updated_at:
            raise UserConflictError("Учётная запись изменилась. Обновите карточку и повторите действие.")

        actor_u = (actor_username or "").strip().lower()
        actor_r = normalize_role(actor_role, fallback="user")

        if existing["role"] == "root" and actor_r != "root":
            raise PermissionError("Недостаточно прав для изменения пользователя с ролью root")

        next_role = existing["role"]
        if role is not None:
            requested_role = normalize_role(role, fallback=existing["role"])
            if u in ROOT_LOGINS and requested_role != "root":
                active_roots = await self.count_active_roots()
                if active_roots <= 1 or actor_u == u:
                    raise PermissionError(
                        "Нельзя понизить учетную запись root, пока в системе нет другого активного root"
                    )
            next_role = requested_role

        if next_role == "root" and existing["role"] != "root":
            if actor_r != "root":
                raise PermissionError("Только пользователь с ролью root может назначать роль root")
            ok_code = await self.verify_and_consume_root_code(
                root_code, actor_username=actor_u or "root", target_username=u
            )
            if not ok_code:
                raise PermissionError(
                    "Для назначения роли root требуется действительный одноразовый код подтверждения (python -m app.cli get-root-code)"
                )

        next_active = existing["is_active"] if is_active is None else bool(is_active)
        if existing["role"] == "root" and (next_role != "root" or not next_active):
            active_roots = await self.count_active_roots()
            if active_roots <= 1:
                raise PermissionError(
                    "Нельзя понизить или деактивировать единственного активного пользователя root"
                )

        if permissions is None:
            if next_role == existing["role"]:
                permissions = existing["permissions"]
            else:
                defaults = ROLE_DEFAULT_PERMISSIONS[existing["role"]]
                permissions = {key: value for key, value in existing["permissions"].items()
                               if value != defaults.get(key)}
        elif merge_permissions:
            permissions = {**existing["permissions"], **permissions}
        next_perms = normalize_permissions(permissions, role=next_role)
        perms_json = json.dumps(next_perms)
        next_name = full_name.strip() if full_name is not None else existing["full_name"]

        row = await self.conn.fetchrow(
            """
            UPDATE public.argus_users
            SET role = $2,
                permissions = $3::jsonb,
                custom_permissions = $3::jsonb,
                full_name = $4,
                is_active = $5,
                updated_at = clock_timestamp()
            WHERE LOWER(username) = $1
            RETURNING id, username, full_name, role, permissions, custom_permissions,
                      is_active, added_by, created_at, updated_at, last_login_at, last_seen_errors_at;
            """,
            u,
            next_role,
            perms_json,
            next_name,
            next_active,
        )
        if not row:
            return None
        user_dict = _row_to_user_dict(row)
        return user_dict

    @serialize_user_mutation
    async def delete_user(
        self,
        username: str,
        *,
        actor_username: Optional[str] = None,
        actor_role: Optional[str] = None,
        expected_updated_at: str | None = None,
    ) -> bool:
        u = username.strip().lower()
        existing = await self.get_user_by_username(u, for_update=True)
        if not existing:
            return False

        if expected_updated_at is not None and existing["updated_at"] != expected_updated_at:
            raise UserConflictError("Учётная запись изменилась. Обновите карточку и повторите действие.")

        actor_u = (actor_username or "").strip().lower()
        actor_r = normalize_role(actor_role, fallback="user")

        if existing.get("role") == "root":
            if actor_r != "root":
                raise PermissionError("Только пользователь с ролью root может удалить другого root")
            if actor_u == u:
                active_roots = await self.count_active_roots()
                if active_roots <= 1:
                    raise PermissionError("Запрещено удалять самого себя, если в системе нет другого активного root")
            active_roots = await self.count_active_roots()
            if active_roots <= 1:
                raise PermissionError("Нельзя удалить единственного активного root-пользователя")

        await self.conn.execute("DELETE FROM public.argus_sessions WHERE LOWER(username) = $1;", u)
        res = await self.conn.execute(
            "DELETE FROM public.argus_users WHERE LOWER(username) = $1;",
            u,
        )
        return res == "DELETE 1"

    async def remember_session(self, token: str, username: str, ttl_hours: int = 24 * 7) -> None:
        clean_user = username.strip().lower()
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
        digest = token_digest(token)
        row = await self.conn.fetchrow(
            "SELECT username, expires_at FROM public.argus_sessions WHERE token_hash = $1;",
            digest,
        )
        if not row:
            revoke_session_cache(token)
            return None
        if row["expires_at"] <= datetime.now(timezone.utc):
            revoke_session_cache(token)
            await self.conn.execute("DELETE FROM public.argus_sessions WHERE token_hash = $1;", digest)
            return None
        uname = str(row["username"]).strip().lower()
        remember_session_cache(token, uname, row["expires_at"])
        return uname or None

    async def revoke_session(self, token: Optional[str]) -> None:
        if not token:
            return
        revoke_session_cache(token)
        await self.conn.execute(
            "DELETE FROM public.argus_sessions WHERE token_hash = $1;",
            token_digest(token),
        )
