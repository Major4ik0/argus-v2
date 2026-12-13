"""Transactional access invalidation and local fan-out."""
import asyncio
from collections import defaultdict
from contextlib import contextmanager

from ..core.database import db_connection

CHANNEL = "argus_access_changed"
_clients = defaultdict(set)


@contextmanager
def watch(username):
    signal = asyncio.Event()
    _clients[username].add(signal)
    try:
        yield signal
    finally:
        _clients[username].discard(signal)
        if not _clients[username]:
            del _clients[username]


async def invalidate(payload):
    if username := payload.get("user"):
        for signal in tuple(_clients.get(username, ())):
            signal.set()
    elif role := payload.get("role"):
        if not _clients:
            return
        async with db_connection() as conn:
            rows = await conn.fetch("""
                SELECT lower(username) AS username FROM public.argus_users
                WHERE role=$1 AND lower(username) = ANY($2::text[])
            """, role, list(_clients))
        for row in rows:
            for signal in tuple(_clients.get(row["username"], ())):
                signal.set()


def invalidate_all():
    # A listener reconnect may have missed notifications. Every subscriber
    # revalidates its own session before the client sees a generic signal.
    for signals in _clients.values():
        for signal in signals:
            signal.set()


async def install_access_triggers(conn):
    await conn.execute("""
        SELECT pg_advisory_xact_lock(684223, 2);

        CREATE OR REPLACE FUNCTION public.argus_notify_account_access() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
        BEGIN
            IF TG_OP = 'UPDATE' THEN
                IF (OLD.role, OLD.is_active, OLD.permissions, OLD.custom_permissions, OLD.permission_overrides, OLD.tavern_access)
                   IS NOT DISTINCT FROM
                   (NEW.role, NEW.is_active, NEW.permissions, NEW.custom_permissions, NEW.permission_overrides, NEW.tavern_access) THEN
                    RETURN NULL;
                END IF;
                IF NOT NEW.is_active AND OLD.is_active THEN
                    DELETE FROM public.argus_sessions WHERE lower(username) = lower(OLD.username);
                END IF;
            ELSE
                DELETE FROM public.argus_sessions WHERE lower(username) = lower(OLD.username);
            END IF;
            PERFORM pg_notify('argus_access_changed', json_build_object('user', lower(OLD.username))::text);
            RETURN NULL;
        END $$;

        DROP TRIGGER IF EXISTS argus_account_access ON public.argus_users;
        CREATE TRIGGER argus_account_access AFTER UPDATE OR DELETE ON public.argus_users
            FOR EACH ROW EXECUTE FUNCTION public.argus_notify_account_access();

        CREATE OR REPLACE FUNCTION public.argus_notify_role_access() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
        BEGIN
            IF NEW.permissions IS DISTINCT FROM OLD.permissions THEN
                PERFORM pg_notify('argus_access_changed', json_build_object('role', NEW.id)::text);
            END IF;
            RETURN NULL;
        END $$;

        DROP TRIGGER IF EXISTS argus_role_access ON public.argus_roles;
        CREATE TRIGGER argus_role_access AFTER UPDATE OF permissions ON public.argus_roles
            FOR EACH ROW EXECUTE FUNCTION public.argus_notify_role_access();

        CREATE OR REPLACE FUNCTION public.argus_notify_session_end() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
        BEGIN
            IF OLD.expires_at > statement_timestamp() THEN
                PERFORM pg_notify('argus_access_changed', json_build_object('user', lower(OLD.username))::text);
            END IF;
            RETURN NULL;
        END $$;

        DROP TRIGGER IF EXISTS argus_session_end ON public.argus_sessions;
        CREATE TRIGGER argus_session_end AFTER DELETE ON public.argus_sessions
            FOR EACH ROW EXECUTE FUNCTION public.argus_notify_session_end();

        DELETE FROM public.argus_sessions AS s USING public.argus_users AS u
        WHERE lower(s.username) = lower(u.username) AND NOT u.is_active;
    """)
