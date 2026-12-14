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
from .secure_approval import ApprovalDenied, issue, require_approval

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
    "tab_sessions",
    "tab_network",
)

FUNCTIONAL_PERMISSION_KEYS = (
    "can_view_admin",
    "can_edit_schedule",
    "can_manage_kiosk",
    "can_manage_theming",
    "can_view_kafedra",
    "can_view_journal",
    "can_manage_sessions",
    "can_manage_network",
)

PERMISSION_KEYS = FUNCTIONAL_PERMISSION_KEYS + TAB_PERMISSION_KEYS

ADMIN_ROLE_KEYS = ("can_view_admin",) + TAB_PERMISSION_KEYS

ROLE_DEFAULT_PERMISSIONS: Dict[str, Dict[str, bool]] = {
    "root": {k: True for k in PERMISSION_KEYS},
    "admin": {k: k not in {"tab_sessions", "can_manage_sessions", "tab_network", "can_manage_network"} for k in PERMISSION_KEYS},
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


PROTECTED_PERMISSION_KEYS = frozenset({"tab_security", "tab_sessions", "can_manage_sessions", "tab_network", "can_manage_network"})

USER_SELECT = """
    SELECT u.*, r.permissions AS role_permissions, r.name AS custom_role_name
    FROM public.argus_users AS u
    LEFT JOIN public.argus_roles AS r ON r.id = u.role
"""


def permission_flags(raw):
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except ValueError:
            return {}
    if not isinstance(raw, dict):
        return {}
    return {key: raw[key] for key in PERMISSION_KEYS if isinstance(raw.get(key), bool)}


def resolve_permissions(role, defaults, overrides):
    if role == "root":
        return default_permissions_dict(True)
    effective = normalize_permissions({**defaults, **overrides}, role="user")
    if overrides.get("can_view_admin") is False:
        effective["can_view_admin"] = False
    return effective


def _row_to_user_dict(row: asyncpg.Record) -> Dict[str, Any]:
    username = str(row["username"]).strip().lower()
    raw_role = row.get("role")
    role = raw_role if row.get("custom_role_name") else normalize_role(raw_role, fallback="user")
    defaults = (
        {**default_permissions_dict(False), **permission_flags(row["role_permissions"])}
        if row.get("custom_role_name") else dict(ROLE_DEFAULT_PERMISSIONS[role])
    )
    explicit = row.get("permission_overrides")
    if explicit is None:
        raw = permission_flags(row.get("custom_permissions")) or permission_flags(row.get("permissions"))
        legacy = normalize_permissions(raw, role=role)
        overrides = {key: value for key, value in legacy.items() if value != defaults.get(key)}
        effective = legacy
    else:
        overrides = permission_flags(explicit)
        effective = resolve_permissions(role, defaults, overrides)
    return {
        "id": row["id"], "username": username, "full_name": row.get("full_name") or "",
        "role": role, "role_name": row.get("custom_role_name"), "is_active": bool(row.get("is_active", True)),
        "is_superadmin": role == "root", "added_by": row.get("added_by") or "LDAP",
        "created_at": iso_timestamp(row.get("created_at")), "updated_at": iso_timestamp(row.get("updated_at")),
        "last_login_at": row.get("last_login_at"), "last_seen_errors_at": row.get("last_seen_errors_at"),
        "permissions": effective, "custom_permissions": effective, "role_permissions": defaults,
        "permission_overrides": overrides,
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
        return dict(cached["permissions"])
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
    rows = await conn.fetch(USER_SELECT)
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
        declined = None
        async with self.conn.transaction():
            await self.conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
            if username := kwargs.get("actor_username"):
                actor = await self.get_user_by_username(username)
                if not actor or not actor["is_active"] or (
                    actor["role"] != "root" and not actor["permissions"].get("tab_security")
                ):
                    raise PermissionError("Недостаточно прав для управления пользователями")
                await self.conn.execute("SELECT set_config('argus.session_actor', $1, true)", actor["username"])
                kwargs["actor_role"] = actor["role"]
                kwargs["actor"] = actor
            try:
                result = await method(self, *args, **kwargs)
            except ApprovalDenied as error:
                # Attempts and denial events must survive the rejected operation.
                declined = error
        if declined:
            raise declined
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

    async def init_tables_and_seed(self, *, update_cache=True) -> None:
        """Upgrade and seed the authentication schema as one transaction."""
        async with self.conn.transaction():
            await self.conn.execute("SELECT pg_advisory_xact_lock(684223, 2)")
            await self._upgrade_auth_tables()
        if update_cache:
            await sync_auth_cache(self.conn)

    async def _upgrade_auth_tables(self):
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

        CREATE TABLE IF NOT EXISTS public.argus_roles (
            id VARCHAR(32) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description VARCHAR(500) NOT NULL DEFAULT '',
            permissions JSONB NOT NULL
        );
        CREATE UNIQUE INDEX IF NOT EXISTS argus_roles_name_lower ON public.argus_roles (LOWER(name));
        CREATE TABLE IF NOT EXISTS public.argus_permission_templates (
            id VARCHAR(32) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description VARCHAR(500) NOT NULL DEFAULT '',
            permissions JSONB NOT NULL
        );
        CREATE UNIQUE INDEX IF NOT EXISTS argus_templates_name_lower
            ON public.argus_permission_templates (LOWER(name));
        ALTER TABLE public.argus_users ADD COLUMN IF NOT EXISTS permission_overrides JSONB;
        ALTER TABLE public.argus_system_codes ADD COLUMN IF NOT EXISTS initiator VARCHAR(100);
        ALTER TABLE public.argus_system_codes ADD COLUMN IF NOT EXISTS binding_hash VARCHAR(64);
        CREATE TABLE IF NOT EXISTS public.argus_approval_attempts (
            initiator VARCHAR(100) PRIMARY KEY,
            window_start TIMESTAMPTZ NOT NULL,
            attempts INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_argus_system_codes_expires
            ON public.argus_system_codes (expires_at);
        CREATE TABLE IF NOT EXISTS public.argus_schema_migrations (
            name text PRIMARY KEY,
            applied_at timestamptz NOT NULL DEFAULT now()
        );
        """
        await self.conn.execute(ddl)
        from .live_access import install_access_triggers
        await install_access_triggers(self.conn)


        # Однократная миграция legacy-таблицы argus_admins, если она была
        has_legacy_table = await self.conn.fetchval("""
            SELECT to_regclass('public.argus_admins') IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM public.argus_schema_migrations WHERE name='legacy_admin_table')
        """)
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
            await self.conn.execute("INSERT INTO public.argus_schema_migrations (name) VALUES ('legacy_admin_table')")

        # Однократный перенос legacy data/admins.json в PostgreSQL и отказ от JSON-хранилища пользователей
        legacy_json_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "admins.json"
        )
        if os.path.isfile(legacy_json_path) and not await self.conn.fetchval("""
            SELECT EXISTS (SELECT 1 FROM public.argus_schema_migrations WHERE name='legacy_admin_json')
        """):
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
                    await self.conn.execute("INSERT INTO public.argus_schema_migrations (name) VALUES ('legacy_admin_json')")
            except (OSError, ValueError):
                # The source file stays available for recovery if the SQL transaction rolls back.
                pass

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

    async def count_active_roots(self) -> int:
        val = await self.conn.fetchval(
            "SELECT COUNT(*) FROM public.argus_users WHERE role = 'root' AND is_active = TRUE;"
        )
        return int(val or 0)

    async def create_root_code(self, *, ttl_seconds=300, created_by, target_username):
        return await issue(self.conn, created_by, "grant_root", target_username, ttl=ttl_seconds)

    async def get_user_by_username(self, username: str, *, for_update: bool = False) -> Optional[Dict[str, Any]]:
        u = (username or "").strip().lower()
        if not u:
            return None
        lock = " FOR UPDATE OF u" if for_update else ""
        row = await self.conn.fetchrow(
            USER_SELECT + " WHERE LOWER(u.username) = $1" + lock, u,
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
            user_dict = await self.get_user_by_username(u)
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
        user_dict = await self.get_user_by_username(u)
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
            WHEN 'laborant' THEN 'laborant' ELSE
            CASE WHEN role LIKE 'role_%' THEN role ELSE 'user' END END"""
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
        rows = await self.conn.fetch(USER_SELECT + """
            ORDER BY CASE u.role WHEN 'root' THEN 0 WHEN 'admin' THEN 1 WHEN 'laborant' THEN 2 ELSE 3 END,
                     u.created_at ASC, u.id ASC
        """)
        return [_row_to_user_dict(row) for row in rows]

    async def role_permissions(self, role: str) -> dict[str, bool]:
        if role in VALID_ROLES:
            return dict(ROLE_DEFAULT_PERMISSIONS[role])
        value = await self.conn.fetchval("SELECT permissions FROM public.argus_roles WHERE id = $1", role)
        if value is None:
            raise ValueError("Роль не найдена")
        return {**default_permissions_dict(False), **permission_flags(value)}

    async def prepare_user_change(
        self, existing, *, username, actor, role=None, permissions=None,
        merge_permissions=False, reset_permissions=False, is_active=None, full_name=None, defaults=None,
    ):
        old_role = existing["role"] if existing else "user"
        next_role = (LEGACY_ROLE_MAP.get(role.strip().lower(), role.strip().lower()) if role else old_role)
        defaults = defaults if defaults is not None else await self.role_permissions(next_role)
        overrides = dict(existing["permission_overrides"]) if existing else {}
        if reset_permissions:
            overrides = {}
        if permissions is not None:
            requested = permission_flags(permissions)
            if merge_permissions:
                overrides.update(requested)
            else:
                # The compatibility APIs send complete permission sets.
                overrides = {key: value for key, value in requested.items() if value != defaults.get(key)}
        effective = resolve_permissions(next_role, defaults, overrides)
        active = (existing["is_active"] if existing else True) if is_active is None else bool(is_active)
        if actor and actor["role"] != "root":
            rank = {"user": 0, "laborant": 1, "admin": 3, "root": 4}
            actor_rank = rank.get(actor["role"], 2)
            if any(rank.get(candidate, 2) > actor_rank for candidate in (old_role, next_role)):
                raise PermissionError("Недостаточно полномочий для этой роли")
            previous = existing["permissions"] if existing else {}
            if username == actor["username"] and (
                role is not None or permissions is not None or reset_permissions or is_active is not None
            ):
                raise PermissionError("Нельзя менять собственную роль, разрешения или состояние")
            if any(enabled and not actor["permissions"].get(key) for grants in (previous, effective)
                   for key, enabled in grants.items()):
                raise PermissionError("Операция затрагивает полномочия, которых у вас нет")
            if any(previous.get(key, False) != effective.get(key, False) or
                   (existing or {}).get("permission_overrides", {}).get(key) != overrides.get(key)
                   for key in PROTECTED_PERMISSION_KEYS):
                raise PermissionError("Защищённые разрешения изменяет только ROOT")
        return {
            "username": username, "role": next_role, "is_active": active, "permissions": effective,
            "permission_overrides": overrides,
            "full_name": full_name.strip() if full_name is not None else (existing["full_name"] if existing else username),
        }

    async def require_root_change(self, existing, proposed, actor, code):
        old_root = existing and existing["role"] == "root"
        target = proposed["username"]
        new_root = proposed["role"] == "root"
        action = None
        if proposed.get("delete") and old_root:
            action = "delete_root"
        elif old_root and not new_root:
            action = "revoke_root"
        elif old_root and existing["is_active"] and not proposed["is_active"]:
            action = "disable_root"
        elif new_root and not old_root:
            action = "grant_root"
        if action is None:
            return
        if not actor or actor["role"] != "root":
            raise PermissionError("Операция доступна только ROOT")
        if action != "grant_root":
            if target in ROOT_LOGINS:
                raise PermissionError("Системная учётная запись аварийного ROOT защищена")
            if existing["is_active"] and await self.count_active_roots() <= 1:
                raise PermissionError("Нельзя удалить, отключить или понизить последнего активного ROOT")
        await require_approval(self.conn, code, actor["username"], action, target)

    async def write_user_change(self, existing, proposed, *, added_by=None):
        target = proposed["username"]
        role, name, active = (proposed[key] for key in ("role", "full_name", "is_active"))
        effective = json.dumps(proposed["permissions"])
        overrides = json.dumps(proposed["permission_overrides"])
        if existing:
            await self.conn.execute("""
                UPDATE public.argus_users
                SET role = $2, full_name = $3, is_active = $4, permissions = $5::jsonb,
                    custom_permissions = $5::jsonb, permission_overrides = $6::jsonb, updated_at = clock_timestamp()
                WHERE lower(username) = $1
            """, target, role, name, active, effective, overrides)
        else:
            inserted = await self.conn.fetchval("""
                INSERT INTO public.argus_users
                    (username, role, full_name, is_active, permissions, custom_permissions, permission_overrides, added_by)
                VALUES ($1, $2, $3, $4, $5::jsonb, $5::jsonb, $6::jsonb, $7)
                ON CONFLICT (lower(username)) DO NOTHING RETURNING id
            """, target, role, name or target, active, effective, overrides, added_by)
            if inserted is None:
                raise UserConflictError("Учётная запись с таким логином уже существует")
        return await self.get_user_by_username(target)

    @serialize_user_mutation
    async def upsert_user(
        self, username: str, added_by: str, *, full_name=None, role="user", permissions=None,
        is_active=True, actor_username=None, actor_role=None, root_code=None, create_only=False, actor=None,
    ):
        target = username.strip().lower()
        if not target or target == "admin":
            raise ValueError("Недопустимый логин пользователя")
        existing = await self.get_user_by_username(target, for_update=True)
        if create_only and existing:
            raise UserConflictError("Учётная запись с таким логином уже существует")
        proposed = await self.prepare_user_change(
            existing, username=target, actor=actor, role=role, permissions=permissions,
            full_name=full_name, is_active=is_active,
        )
        await self.require_root_change(existing, proposed, actor, root_code)
        return await self.write_user_change(existing, proposed, added_by=added_by)

    @serialize_user_mutation
    async def update_user_permissions(
        self, username, permissions, *, merge_permissions=False, reset_permissions=False, role=None,
        full_name=None, is_active=None, actor_username=None, actor_role=None, root_code=None,
        expected_updated_at=None, actor=None,
    ):
        target = username.strip().lower()
        existing = await self.get_user_by_username(target, for_update=True)
        if existing is None:
            return None
        if expected_updated_at is not None and existing["updated_at"] != expected_updated_at:
            raise UserConflictError("Учётная запись изменилась. Обновите карточку и повторите действие.")
        proposed = await self.prepare_user_change(
            existing, username=target, actor=actor, role=role, permissions=permissions,
            merge_permissions=merge_permissions, reset_permissions=reset_permissions, full_name=full_name, is_active=is_active,
        )
        await self.require_root_change(existing, proposed, actor, root_code)
        return await self.write_user_change(existing, proposed)

    @serialize_user_mutation
    async def delete_user(
        self, username, *, actor_username=None, actor_role=None, root_code=None, expected_updated_at=None, actor=None,
    ):
        target = username.strip().lower()
        existing = await self.get_user_by_username(target, for_update=True)
        if existing is None:
            return False
        if expected_updated_at is not None and existing["updated_at"] != expected_updated_at:
            raise UserConflictError("Учётная запись изменилась. Обновите карточку и повторите действие.")
        proposed = await self.prepare_user_change(existing, username=target, actor=actor, is_active=False)
        await self.require_root_change(existing, {**proposed, "delete": True}, actor, root_code)
        await self.conn.execute("DELETE FROM public.argus_users WHERE LOWER(username) = $1", target)
        return True

    async def remember_session(self, token: str, username: str, ttl_hours: int = 24 * 7, *, ip=None, client_os=None, client_browser=None) -> None:
        from uuid import uuid4

        clean_user = username.strip().lower()
        if not token or not clean_user:
            return
        expires_at = datetime.now(timezone.utc) + timedelta(hours=ttl_hours)
        digest = token_digest(token)
        async with self.conn.transaction():
            if ip is not None:
                from .network_policy import LOCK

                await self.conn.execute(LOCK)
                # The ledger may not exist in narrow service fixtures. Production initializes it
                # before accepting requests through the network middleware.
                ready = await self.conn.fetchval("""
                    SELECT EXISTS(SELECT 1 FROM information_schema.columns
                        WHERE table_schema='public' AND table_name='argus_game_restrictions'
                          AND column_name='network_scope')
                """)
                if ready and await self.conn.fetchval("""
                    SELECT EXISTS(SELECT 1 FROM public.argus_game_restrictions WHERE network_scope='all'
                        AND enabled AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now())
                        AND family(ip_from)=family($1::inet) AND $1::inet BETWEEN ip_from AND ip_to)
                """, ip):
                    raise PermissionError("Доступ ограничен сетевым правилом")
            inserted = await self.conn.fetchval(
                """
                INSERT INTO public.argus_sessions
                    (token_hash, username, expires_at, login_ip, last_ip, last_activity_at, client_os, client_browser, public_id)
                SELECT $1, lower(username), $3, $4, $4, now(), $5, $6, $7 FROM public.argus_users
                WHERE lower(username) = $2 AND is_active
                FOR SHARE
                ON CONFLICT (token_hash) DO UPDATE
                SET username = EXCLUDED.username,
                    expires_at = EXCLUDED.expires_at
                RETURNING token_hash;
                """,
                digest,
                clean_user,
                expires_at, ip, client_os, client_browser, uuid4(),
            )
            if not inserted:
                raise PermissionError("Учётная запись отключена или удалена")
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
        async with self.conn.transaction():
            await self.conn.execute("SELECT set_config('argus.session_end', 'logout', true)")
            await self.conn.execute(
                "DELETE FROM public.argus_sessions WHERE token_hash = $1;", token_digest(token),
            )
