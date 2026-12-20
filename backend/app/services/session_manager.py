"""Session metadata and ephemeral presence for the existing ARGUS sessions."""
import asyncio
import logging
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from .game_restrictions import parse_address
from uuid import UUID

from ..core.database import db_connection

MODULES = frozenset({
    "schedule", "admin", "admin/users", "admin/roles", "admin/access", "admin/sessions",
    "admin/network", "admin/schedule", "admin/sync", "admin/screens", "admin/cameras", "admin/monitoring",
    "admin/database", "admin/audit", "admin/logs", "admin/settings", "journal", "kafedra", "games",
})
CONTACT_TIMEOUT = 90
IDLE_SECONDS = 300
logger = logging.getLogger(__name__)


def peer_ip(connection):
    try:
        return str(parse_address(connection.client.host)) if connection.client else None
    except ValueError:
        return None


def client_platform(agent):
    agent = agent[:512]
    systems = (("Windows NT 6.1", "Windows 7"), ("Windows NT 10.0", "Windows"),
               ("Windows", "Windows"), ("Android", "Android"), ("iPhone", "iOS"),
               ("iPad", "iPadOS"), ("Mac OS X", "macOS"), ("Linux", "Linux"))
    browsers = (("Edg", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"),
                ("Chrome/", "Chrome"), ("Safari/", "Safari"), ("Trident/", "Internet Explorer"))
    return tuple(next((name for marker, name in values if marker in agent), None)
                 for values in (systems, browsers))


@dataclass(eq=False)
class Tab:
    session_id: UUID
    ip: str | None
    contact: float
    module: str | None = None


tabs = set()
pending = {}


def record_contact(tab, payload):
    if not isinstance(payload, dict) or payload.get("type") != "presence":
        return False
    module = payload.get("module")
    tab.module = module if isinstance(module, str) and module in MODULES else None
    tab.contact = asyncio.get_running_loop().time()
    observed = datetime.now(timezone.utc)
    previous = pending.get(tab.session_id)
    activity = observed if payload.get("active") is True else previous[2] if previous else None
    pending[tab.session_id] = (tab.ip, observed, activity)
    return True


def presence():
    cutoff = asyncio.get_running_loop().time() - CONTACT_TIMEOUT
    grouped = {}
    for tab in tabs:
        if tab.contact <= cutoff:
            continue
        count, sections = grouped.setdefault(tab.session_id, (0, set()))
        if tab.module:
            sections.add(tab.module)
        grouped[tab.session_id] = (count + 1, sections)
    return grouped


async def session_uuid_default(conn):
    # PostgreSQL 13+ has the built-in generator. An extension in a user's
    # search_path is irrelevant. Application inserts always use Python UUIDv4.
    available = await conn.fetchval("""
        SELECT has_function_privilege(to_regprocedure('pg_catalog.gen_random_uuid()'), 'EXECUTE')
    """)
    if available:
        return "pg_catalog.gen_random_uuid()"
    return """pg_catalog.md5(pg_catalog.random()::text || pg_catalog.clock_timestamp()::text
               || pg_catalog.pg_backend_pid()::text || pg_catalog.random()::text)::uuid"""


async def install_session_schema(conn):
    from uuid import uuid4

    await conn.execute("""
        ALTER TABLE public.argus_sessions ADD COLUMN IF NOT EXISTS public_id uuid;
    """)
    default = await session_uuid_default(conn)
    await conn.execute(f"ALTER TABLE public.argus_sessions ALTER COLUMN public_id SET DEFAULT {default}")
    while missing := await conn.fetch("""
        SELECT token_hash FROM public.argus_sessions WHERE public_id IS NULL ORDER BY token_hash LIMIT 1000
    """):
        await conn.execute("""
            UPDATE public.argus_sessions s SET public_id = batch.id
            FROM unnest($1::varchar[], $2::uuid[]) AS batch(digest, id)
            WHERE s.token_hash = batch.digest AND s.public_id IS NULL
        """, [row["token_hash"] for row in missing], [uuid4() for _ in missing])
    await conn.execute("ALTER TABLE public.argus_sessions ALTER COLUMN public_id SET NOT NULL")

    await conn.execute("""
        ALTER TABLE public.argus_sessions
            ADD COLUMN IF NOT EXISTS login_ip inet,
            ADD COLUMN IF NOT EXISTS last_ip inet,
            ADD COLUMN IF NOT EXISTS last_contact_at timestamptz,
            ADD COLUMN IF NOT EXISTS last_activity_at timestamptz,
            ADD COLUMN IF NOT EXISTS client_os text,
            ADD COLUMN IF NOT EXISTS client_browser text;
        CREATE UNIQUE INDEX IF NOT EXISTS argus_session_public_id ON public.argus_sessions(public_id);
        CREATE INDEX IF NOT EXISTS argus_session_expiry ON public.argus_sessions(expires_at);
        CREATE INDEX IF NOT EXISTS argus_session_username ON public.argus_sessions(lower(username));
        CREATE INDEX IF NOT EXISTS argus_session_created ON public.argus_sessions(created_at);
        CREATE INDEX IF NOT EXISTS argus_session_activity ON public.argus_sessions(last_activity_at);
        CREATE TABLE IF NOT EXISTS public.argus_session_history (
            id bigserial PRIMARY KEY,
            session_id uuid NOT NULL,
            username text NOT NULL,
            event text NOT NULL,
            happened_at timestamptz NOT NULL,
            actor text
        );
        ALTER TABLE public.argus_session_history ADD COLUMN IF NOT EXISTS actor text;
        CREATE INDEX IF NOT EXISTS argus_session_history_date ON public.argus_session_history(happened_at);
        CREATE INDEX IF NOT EXISTS argus_session_history_session ON public.argus_session_history(session_id);

        CREATE OR REPLACE FUNCTION public.argus_record_session_event() RETURNS trigger
        LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
        BEGIN
            IF TG_OP = 'INSERT' THEN
                INSERT INTO public.argus_session_history (session_id, username, event, happened_at)
                VALUES (NEW.public_id, NEW.username, 'login', NEW.created_at);
            ELSE
                INSERT INTO public.argus_session_history (session_id, username, event, happened_at, actor)
                VALUES (OLD.public_id, OLD.username,
                    CASE WHEN OLD.expires_at <= statement_timestamp() THEN 'expired'
                         ELSE coalesce(nullif(current_setting('argus.session_end', true), ''), 'revoked') END,
                    least(OLD.expires_at, statement_timestamp()),
                    nullif(current_setting('argus.session_actor', true), ''));
                IF coalesce(current_setting('argus.session_end', true), '')
                    NOT IN ('account_disabled', 'account_deleted') THEN
                    PERFORM pg_notify('argus_access_changed',
                        json_build_object('session', OLD.public_id, 'user', lower(OLD.username))::text);
                END IF;
            END IF;
            RETURN NULL;
        END $$;
        DROP TRIGGER IF EXISTS argus_session_end ON public.argus_sessions;
        CREATE TRIGGER argus_session_end AFTER INSERT OR DELETE ON public.argus_sessions
            FOR EACH ROW EXECUTE PROCEDURE public.argus_record_session_event();
    """)


async def maintenance():
    while True:
        await asyncio.sleep(30)
        batch = dict(pending)
        try:
            async with db_connection() as conn:
                entries = list(batch.items())
                for start in range(0, len(entries), 500):
                    chunk = entries[start:start + 500]
                    await conn.execute("""
                        UPDATE public.argus_sessions s
                        SET last_ip = coalesce(p.ip, s.last_ip),
                            last_contact_at = p.contact, last_activity_at = greatest(s.last_activity_at, p.activity)
                        FROM unnest($1::uuid[], $2::inet[], $3::timestamptz[], $4::timestamptz[])
                             AS p(id, ip, contact, activity)
                        WHERE s.public_id = p.id AND s.expires_at > now()
                            AND (s.last_contact_at IS NULL OR p.contact > s.last_contact_at)
                    """, [key for key, _ in chunk], *[list(values) for values in zip(*(value for _, value in chunk))])
                await conn.execute("""
                    DELETE FROM public.argus_sessions WHERE token_hash IN (
                        SELECT token_hash FROM public.argus_sessions WHERE expires_at <= now()
                        ORDER BY expires_at LIMIT 1000 FOR UPDATE SKIP LOCKED
                    );
                    DELETE FROM public.argus_approval_attempts WHERE initiator IN (
                        SELECT initiator FROM public.argus_approval_attempts
                        WHERE initiator LIKE 'login:%' AND window_start < now() - interval '1 day'
                        LIMIT 1000 FOR UPDATE SKIP LOCKED
                    );
                    DELETE FROM public.argus_session_history WHERE id IN (
                        SELECT id FROM public.argus_session_history WHERE happened_at < now() - interval '30 days'
                        ORDER BY happened_at LIMIT 5000 FOR UPDATE SKIP LOCKED
                    );
                """)
        except Exception:
            logger.warning("Не удалось обновить состояние сессий или очистить историю", exc_info=True)
        finally:
            for key, value in batch.items():
                if pending.get(key) is value:
                    pending.pop(key)


@asynccontextmanager
async def session_maintenance():
    task = asyncio.create_task(maintenance())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
