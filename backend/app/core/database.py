import asyncio
import logging
from time import monotonic
from contextlib import asynccontextmanager
from functools import partial
from typing import AsyncGenerator, Optional
import asyncpg
from fastapi import HTTPException
from .config import settings

pool: Optional[asyncpg.Pool] = None


logger = logging.getLogger(__name__)
_init_lock = asyncio.Lock()
_retry_at = 0.0
_schema_failed = False
DB_SCHEMA_ERRORS = (asyncpg.UndefinedColumnError, asyncpg.UndefinedTableError,
                    asyncpg.UndefinedFunctionError, asyncpg.InsufficientPrivilegeError, asyncpg.PostgresSyntaxError)
DB_CONNECTION_ERRORS = (asyncpg.PostgresConnectionError, OSError, TimeoutError)


class SchemaNotReady(RuntimeError):
    pass


async def init_kiosk_tables(conn) -> None:
    """Create the kiosk service tables using the startup transaction."""
    from ..services.session_manager import session_uuid_default
    sql = """
    CREATE TABLE IF NOT EXISTS public.argus_kiosks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL, created_by TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        paired_at TIMESTAMPTZ, last_seen TIMESTAMPTZ, revoked_at TIMESTAMPTZ,
        expires_at TIMESTAMPTZ NOT NULL,
        code_digest TEXT UNIQUE, token_digest TEXT UNIQUE,
        video BOOLEAN NOT NULL DEFAULT false, photos BOOLEAN NOT NULL DEFAULT false
    );

    CREATE TABLE IF NOT EXISTS public.teacher_biometrics (
        teacher_id INTEGER PRIMARY KEY REFERENCES public.people(mid) ON DELETE CASCADE,
        photo_path VARCHAR(255),
        embedding BYTEA NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE public.teacher_biometrics ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    ALTER TABLE public.teacher_biometrics ADD COLUMN IF NOT EXISTS photo_data BYTEA;

    CREATE TABLE IF NOT EXISTS public.teacher_photos (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER NOT NULL REFERENCES public.people(mid) ON DELETE CASCADE,
        file_path TEXT NOT NULL,
        embedding BYTEA NOT NULL,
        is_primary BOOLEAN DEFAULT FALSE,
        photo_data BYTEA,
        content_type VARCHAR(64) DEFAULT 'image/jpeg',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE public.teacher_photos ADD COLUMN IF NOT EXISTS photo_data BYTEA;
    ALTER TABLE public.teacher_photos ADD COLUMN IF NOT EXISTS content_type VARCHAR(64) DEFAULT 'image/jpeg';

    CREATE INDEX IF NOT EXISTS idx_teacher_photos_teacher_id ON public.teacher_photos(teacher_id);

    INSERT INTO public.teacher_photos (teacher_id, file_path, embedding, is_primary, photo_data, created_at)
    SELECT tb.teacher_id, COALESCE(tb.photo_path, ''), tb.embedding, TRUE, tb.photo_data, COALESCE(tb.created_at, NOW())
    FROM public.teacher_biometrics tb
    WHERE tb.embedding IS NOT NULL
      AND NOT EXISTS (
          SELECT 1 FROM public.teacher_photos tp WHERE tp.teacher_id = tb.teacher_id
      );

    CREATE TABLE IF NOT EXISTS public.kiosk_recognition_logs (
        id SERIAL PRIMARY KEY,
        teacher_id INTEGER NOT NULL REFERENCES public.people(mid) ON DELETE CASCADE,
        confidence REAL NOT NULL,
        recognized_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS public.kiosk_settings (
        key VARCHAR(50) PRIMARY KEY,
        value TEXT NOT NULL
    );

    INSERT INTO public.kiosk_settings (key, value)
    VALUES 
        ('camera_source', '0'),
        ('recognition_threshold', '0.48'),
        ('similarity_threshold', '0.48'),
        ('carousel_interval', '6'),
        ('carousel_active', 'true'),
        ('start_day_mode', 'today'),
        ('font_scale', 'normal'),
        ('font_scale_display', 'normal'),
        ('font_scale_schedule', 'normal'),
        ('idle_timeout', '6'),
        ('person_timeout', '6'),
        ('is_active', 'true'),
        ('active', 'true'),
        ('camera_flip', 'false')
    ON CONFLICT (key) DO NOTHING;
    """
    await conn.execute(sql.replace("gen_random_uuid()", await session_uuid_default(conn)))

async def sync_teacher_photos_storage(conn: asyncpg.Connection) -> None:
    """
    Двусторонняя синхронизация фото преподавателей между PostgreSQL (photo_data) и локальной папкой uploads/teachers:
    - восстанавливает отсутствующие файлы на диске при переносе Docker-образа на другой сервер;
    - дозаполняет photo_data в БД для ранее загруженных файлов с локального диска.
    """
    import os
    teachers_dir = os.path.abspath(
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "teachers")
    )
    os.makedirs(teachers_dir, exist_ok=True)
    try:
        rows = await conn.fetch(
            "SELECT id, file_path, photo_data FROM public.teacher_photos ORDER BY id ASC;"
        )
        for r in rows:
            fname = os.path.basename(r["file_path"] or "")
            if not fname:
                continue
            fpath = os.path.join(teachers_dir, fname)
            if r["photo_data"]:
                if not os.path.exists(fpath):
                    with open(fpath, "wb") as f:
                        f.write(bytes(r["photo_data"]))
            elif os.path.isfile(fpath):
                with open(fpath, "rb") as f:
                    raw = f.read()
                if raw:
                    await conn.execute(
                        "UPDATE public.teacher_photos SET photo_data = $2 WHERE id = $1;",
                        r["id"],
                        raw,
                    )

        tb_rows = await conn.fetch(
            "SELECT teacher_id, photo_path, photo_data FROM public.teacher_biometrics;"
        )
        for tr in tb_rows:
            fname = os.path.basename(tr["photo_path"] or "")
            if not fname:
                continue
            fpath = os.path.join(teachers_dir, fname)
            if tr["photo_data"]:
                if not os.path.exists(fpath):
                    with open(fpath, "wb") as f:
                        f.write(bytes(tr["photo_data"]))
            elif os.path.isfile(fpath):
                with open(fpath, "rb") as f:
                    raw = f.read()
                if raw:
                    await conn.execute(
                        "UPDATE public.teacher_biometrics SET photo_data = $2 WHERE teacher_id = $1;",
                        tr["teacher_id"],
                        raw,
                    )
    except Exception as exc:
        print(f"Предупреждение синхронизации фото преподавателей: {exc}")


async def validate_session_schema(conn):
    """Probe the real columns, constraints and privileges used by live sessions."""
    await conn.fetch("""
        SELECT public_id, token_hash, username, expires_at, created_at, login_ip,
               last_ip, last_contact_at, last_activity_at, client_os, client_browser
        FROM public.argus_sessions LIMIT 0
    """)
    await conn.fetch("""
        SELECT id, session_id, username, event, happened_at, actor
        FROM public.argus_session_history LIMIT 0
    """)
    valid = await conn.fetchval("""
        SELECT a.atttypid = 'pg_catalog.uuid'::regtype AND a.attnotnull AND a.atthasdef
        AND EXISTS (
            SELECT 1 FROM pg_catalog.pg_index i
            WHERE i.indrelid=a.attrelid AND i.indisvalid AND i.indisunique
              -- PostgreSQL 9.6 has no included columns and no indnkeyatts field.
              AND coalesce((to_jsonb(i)->>'indnkeyatts')::int, i.indnatts)=1
              AND i.indkey[0]=a.attnum AND i.indpred IS NULL
        )
        AND EXISTS (
            SELECT 1 FROM pg_catalog.pg_trigger t
            WHERE t.tgrelid=a.attrelid AND t.tgname='argus_session_end'
              AND t.tgenabled IN ('O', 'A')
        )
        AND (SELECT bool_and(has_table_privilege(name, privilege)) FROM (VALUES
             ('public.argus_sessions', 'SELECT'), ('public.argus_sessions', 'INSERT'),
             ('public.argus_sessions', 'UPDATE'), ('public.argus_sessions', 'DELETE'),
             ('public.argus_session_history', 'SELECT'), ('public.argus_session_history', 'INSERT'),
             ('public.argus_session_history', 'DELETE')
        ) AS perms(name, privilege))
        FROM pg_catalog.pg_attribute a
        WHERE a.attrelid='public.argus_sessions'::regclass
          AND a.attname='public_id' AND NOT a.attisdropped
    """)
    if not valid:
        raise SchemaNotReady("UUID, индекс, триггер или права служебной схемы сессий не готовы")


async def validate_service_schema(conn):
    await validate_session_schema(conn)
    await conn.fetch("""
        SELECT s.key, n.network_scope, h.prefix, calendar.variant_id
        FROM public.kiosk_settings s
        CROSS JOIN public.argus_game_restrictions n
        CROSS JOIN public.argus_named_networks h
        CROSS JOIN public.argus_variant_calendar calendar
        LIMIT 0
    """)


async def initialize_schema(conn):
    from ..services.admin_service import AdminService, sync_auth_cache
    from ..services.game_restrictions import ensure_game_restrictions
    from ..services.notification_service import ensure_notification_tables
    from ..services.schedule_meta_service import sync_variant_calendar

    steps = (
        ("Access Control и сессии", partial(AdminService(conn).init_tables_and_seed, update_cache=False)),
        ("киоск и видеонастройки", partial(init_kiosk_tables, conn)),
        ("сетевые ограничения", partial(ensure_game_restrictions, conn)),
        ("уведомления", partial(ensure_notification_tables, conn)),
        ("календарь расписания", partial(sync_variant_calendar, conn)),
        ("проверка служебной схемы", partial(validate_service_schema, conn)),
    )
    async with conn.transaction():
        for name, migrate in steps:
            try:
                await migrate()
            except Exception as exc:
                exc.add_note(f"Этап миграции: {name}. PostgreSQL {conn.get_settings().server_version}")
                raise
    await sync_auth_cache(conn)
    await sync_teacher_photos_storage(conn)


async def init_db_pool() -> Optional[asyncpg.Pool]:
    """Publish a pool only after the service schema has committed."""
    global pool, _retry_at, _schema_failed
    async with _init_lock:
        if pool is not None or monotonic() < _retry_at:
            return pool
        candidate = None
        try:
            candidate = await asyncpg.create_pool(
                host=settings.DB_HOST, port=settings.DB_PORT, user=settings.DB_USER,
                password=settings.DB_PASSWORD, database=settings.DB_NAME,
                min_size=1, max_size=10, timeout=5.0, command_timeout=10.0,
                server_settings={"timezone": "UTC"},
            )
            async with candidate.acquire() as conn:
                await initialize_schema(conn)
        except asyncio.CancelledError:
            if candidate is not None:
                candidate.terminate()
            raise
        except Exception as exc:
            _schema_failed = candidate is not None and not isinstance(exc, DB_CONNECTION_ERRORS)
            if candidate is not None:
                candidate.terminate()
            _retry_at = monotonic() + 10
            logger.exception(
                "PostgreSQL: не удалось %s (SQLSTATE %s)",
                "подготовить служебную схему" if _schema_failed else "установить соединение",
                getattr(exc, "sqlstate", "—"),
            )
            return None
        pool = candidate
        _schema_failed = False
        _retry_at = 0
        logger.info("PostgreSQL: подключение и служебная схема готовы")
        return pool


async def close_db_pool() -> None:
    global pool
    async with _init_lock:
        previous, pool = pool, None
        if previous is not None:
            try:
                await asyncio.wait_for(previous.close(), timeout=10)
            except TimeoutError:
                previous.terminate()


async def restart_db_pool() -> asyncpg.Pool:
    global _retry_at
    await close_db_pool()
    _retry_at = 0
    candidate = await init_db_pool()
    if candidate is None:
        raise database_unavailable()
    return candidate


def database_unavailable(schema_problem=None):
    if schema_problem is None:
        schema_problem = _schema_failed
    return HTTPException(503, detail=(
        "Служебная схема PostgreSQL не готова" if schema_problem else "PostgreSQL временно недоступна"
    ))


@asynccontextmanager
async def db_connection() -> AsyncGenerator[asyncpg.Connection, None]:
    current = pool if pool is not None else await init_db_pool()
    if current is None:
        raise database_unavailable()
    try:
        async with current.acquire() as connection:
            yield connection
    except DB_SCHEMA_ERRORS + (SchemaNotReady,) as exc:
        logger.error("PostgreSQL: ошибка служебной схемы (SQLSTATE %s)", getattr(exc, "sqlstate", "—"))
        raise database_unavailable(True) from exc
    except DB_CONNECTION_ERRORS as exc:
        raise database_unavailable(False) from exc


async def get_db_connection() -> AsyncGenerator[asyncpg.Connection, None]:
    async with db_connection() as connection:
        yield connection


async def readiness():
    """Recheck the active connection and schema without exposing database errors."""
    try:
        async with db_connection() as conn:
            db_version = await conn.fetchval("SELECT version()")
            await validate_service_schema(conn)
    except HTTPException as exc:
        if exc.status_code != 503:
            raise
        failed_schema = exc.detail == database_unavailable(True).detail
        return 503, {"status": "unavailable", "database": "connected" if failed_schema else "unavailable",
                     "schema": "not_ready" if failed_schema else "unknown"}
    return 200, {"status": "ok", "database": "connected", "schema": "ready", "postgres_version": db_version}
