"""Canonical configuration values and authorised, local configuration changes."""
import asyncio
import re

import asyncpg
from fastapi import HTTPException, Request

from ..core.config import DEFAULT_DB_PASSWORD, settings
from ..core.database import db_connection
from ..core.security import get_current_user, require_root
from .audit_service import AuditService
from .secure_approval import CONFIG_TARGETS, consume

CONFIG_LOCK = asyncio.Lock()
MASK = "••••••••"
HOST = re.compile(r"[a-zA-Z0-9._:%-]{1,253}")
DOMAIN = re.compile(r"[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*")


def canonical_config(action, data):
    if action == "ldap":
        server = str(data["ad_server"]).strip()
        domain = str(data["ad_domain"]).strip()
        if not HOST.fullmatch(server) or not DOMAIN.fullmatch(domain) or len(domain) > 253:
            raise ValueError("Укажите допустимые адрес и домен LDAP")
        return {"ad_server": server, "ad_domain": domain}
    if action not in ("database", "source_database"):
        raise ValueError("Неизвестный тип настройки")
    prefix = "SOURCE_DB_" if action == "source_database" else "DB_"
    host = str(data["host"]).strip()
    port = int(data.get("port", 5432))
    user = str(data["user"]).strip()
    name = str(data["db_name"]).strip()
    password = data.get("password")
    if password is None or password in ("", MASK):
        password = getattr(settings, prefix + "PASSWORD")
    if not HOST.fullmatch(host) or not 1 <= port <= 65535 or not user or not name:
        raise ValueError("Проверьте хост, порт, пользователя и имя базы данных")
    if action == "database" and settings.is_prod and (not password or password == DEFAULT_DB_PASSWORD):
        raise ValueError("Рабочая PostgreSQL требует непустой пароль без значения по умолчанию")
    resolved = {"host": host, "port": port, "user": user, "db_name": name, "password": str(password)}
    if action == "source_database":
        resolved["enabled"] = bool(data.get("enabled", True))
    return resolved


def validated_config(action, data):
    try:
        return canonical_config(action, data)
    except (ValueError, KeyError, TypeError) as error:
        raise HTTPException(422, "Проверьте параметры подключения") from error


async def authorize_config_write(request: Request):
    # A connection from the old pool must not remain checked out while the
    # handler switches pools or verifies a remote service.
    async with db_connection() as conn:
        actor = await get_current_user(request, conn)
        try:
            return require_root(actor)
        except HTTPException:
            await AuditService(conn).record(
                actor_username=actor.username, actor_role=actor.role, action_type="APPROVAL_DECLINED",
                entity_type="secure_configuration", entity_id=request.url.path,
                details={"result": "denied", "reason": "requires_root"},
            )
            raise


async def approve_config(actor, action, settings_dict, code):
    async with db_connection() as conn:
        async with conn.transaction():
            await conn.execute("SELECT pg_advisory_xact_lock(684223, 1)")
            allowed = await consume(conn, code, actor.username, action, CONFIG_TARGETS[action], settings_dict)
    if not allowed:
        raise HTTPException(403, "Требуется действительный одноразовый код для этих параметров")


async def verify_config_actor(actor):
    async with db_connection() as conn:
        allowed = await conn.fetchval(
            "SELECT is_active AND role = 'root' FROM public.argus_users WHERE lower(username)=$1",
            actor.username,
        )
    if not allowed:
        raise HTTPException(403, "Полномочия ROOT отозваны")


async def record_config_result(actor, action, succeeded):
    async with db_connection() as conn:
        await AuditService(conn).record(
            actor_username=actor.username, actor_role="root",
            action_type="CONFIG_UPDATE" if succeeded else "CONFIG_UPDATE_FAILED",
            entity_type="secure_configuration", entity_id=CONFIG_TARGETS[action],
            details={"action": action, "result": "success" if succeeded else "failed"},
        )


def connection_options(config):
    return {
        "host": config["host"], "port": config["port"], "user": config["user"],
        "database": config["db_name"], "password": config["password"], "timeout": 4,
        "command_timeout": 4,
    }


async def test_postgres(config):
    conn = await asyncpg.connect(**connection_options(config))
    try:
        await conn.fetchval("SELECT 1")
    finally:
        await conn.close(timeout=3)
