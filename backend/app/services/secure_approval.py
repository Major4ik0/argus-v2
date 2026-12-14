"""One-time approvals issued by the server console."""
import hashlib
import hmac
import json
import re
import secrets
from datetime import datetime, timedelta, timezone

from .audit_service import AuditService

USER_ACTIONS = {"grant_root", "revoke_root", "disable_root", "delete_root", "end_root_session", "network_change"}
CONFIG_TARGETS = {"database": "primary", "source_database": "secondary", "ldap": "directory"}
CODE_PATTERN = re.compile(r"ARGUS-(?:[0-9A-F]{8}-){3}[0-9A-F]{8}")


class ApprovalDenied(PermissionError):
    pass


def _digest(code):
    return hashlib.sha256(code.encode()).hexdigest()


def _binding(code, params):
    canonical = json.dumps(params, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return hmac.new(code.encode(), canonical.encode(), hashlib.sha256).hexdigest()


async def _audit(conn, actor, purpose, target, result):
    await AuditService(conn).record(
        actor_username=actor, actor_role="root", action_type="APPROVAL_" + result.upper(),
        entity_type="secure_approval", entity_id=target,
        details={"purpose": purpose, "result": result},
    )


async def issue(conn, actor, purpose, target, params=None, *, ttl=300):
    actor = actor.strip().lower()
    target = target.strip().lower()
    if purpose not in USER_ACTIONS and CONFIG_TARGETS.get(purpose) != target:
        raise ValueError("Недопустимое действие или объект")
    if not actor or not target or len(target) > 100 or not 1 <= ttl <= 900:
        raise ValueError("Проверьте инициатора, объект и срок подтверждения")
    if (purpose in CONFIG_TARGETS or purpose in {"end_root_session", "network_change"}) != isinstance(params, dict):
        raise ValueError("Для подтверждения настройки передайте её параметры")
    active = await conn.fetchval(
        "SELECT is_active AND role = 'root' FROM public.argus_users WHERE lower(username) = $1", actor,
    )
    if not active:
        raise ApprovalDenied("Код можно выпустить только для активного ROOT")
    raw = secrets.token_hex(16).upper()
    code = "ARGUS-" + "-".join(raw[index:index + 8] for index in range(0, len(raw), 8))
    expires = datetime.now(timezone.utc) + timedelta(seconds=ttl)
    await conn.execute("""
        DELETE FROM public.argus_system_codes WHERE expires_at < NOW() - INTERVAL '1 day';
        DELETE FROM public.argus_approval_attempts WHERE window_start < NOW() - INTERVAL '1 day';
    """)
    await conn.execute("""
        INSERT INTO public.argus_system_codes
            (code_hash, purpose, target_username, created_by, expires_at, initiator, binding_hash)
        VALUES ($1, $2, $3, 'cli', $4, $5, $6)
    """, _digest(code), purpose, target, expires, actor, _binding(code, params))
    await _audit(conn, actor, purpose, target, "issued")
    return code, expires


async def consume(conn, raw_code, actor, purpose, target, params=None):
    """Call within the operation's transaction. Commit declined attempts as well."""
    active = await conn.fetchval(
        "SELECT is_active AND role = 'root' FROM public.argus_users WHERE lower(username) = $1", actor,
    )
    if not active:
        return False

    code = (raw_code or "").strip().upper()
    allowed = False
    if code:
        attempts = await conn.fetchval("""
            INSERT INTO public.argus_approval_attempts AS a (initiator, window_start, attempts)
                VALUES ($1, NOW(), 1)
            ON CONFLICT (initiator) DO UPDATE SET
                attempts = CASE WHEN a.window_start <= NOW() - INTERVAL '5 minutes'
                                THEN 1 ELSE least(a.attempts + 1, 8) END,
                window_start = CASE WHEN a.window_start <= NOW() - INTERVAL '5 minutes'
                                    THEN NOW() ELSE a.window_start END
            RETURNING attempts
        """, actor)
        if attempts <= 6 and CODE_PATTERN.fullmatch(code):
            allowed = bool(await conn.fetchval("""
                UPDATE public.argus_system_codes SET used_at = clock_timestamp(), used_by = $2
                WHERE code_hash = $1 AND initiator = $2 AND purpose = $3
                  AND target_username = $4 AND binding_hash = $5
                  AND expires_at > clock_timestamp() AND used_at IS NULL
                RETURNING id
            """, _digest(code), actor, purpose, target, _binding(code, params)))
        if attempts > 7:
            # One rejection at the start of lockout is sufficient for audit.
            return False
    await _audit(conn, actor, purpose, target, "confirmed" if allowed else "declined")
    return allowed


async def require_approval(conn, raw_code, actor, purpose, target, params=None):
    if not await consume(conn, raw_code, actor, purpose, target, params):
        raise ApprovalDenied("Требуется действительный одноразовый код подтверждения для этой операции")
