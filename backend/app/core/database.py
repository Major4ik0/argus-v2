import asyncio
from contextlib import asynccontextmanager
from typing import AsyncGenerator, Optional
import asyncpg
from fastapi import HTTPException
from .config import settings

pool: Optional[asyncpg.Pool] = None


async def init_kiosk_tables() -> None:
    """Создание таблиц для умного табло и биометрии, если они не существуют."""
    global pool
    if not pool:
        return
    sql = """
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
    try:
        async with pool.acquire() as conn:
            await conn.execute(sql)
            await sync_teacher_photos_storage(conn)
    except Exception as e:
        print(f"Ошибка инициализации таблиц киоска: {e}")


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


async def init_auth_tables() -> None:
    """Безопасная инициализация служебных таблиц пользователей, сессий, аудита и календаря в PostgreSQL."""
    global pool
    if not pool:
        return
    try:
        from ..services.admin_service import AdminService
        from ..services.game_restrictions import ensure_game_restrictions
        from ..services.notification_service import ensure_notification_tables
        from ..services.schedule_meta_service import ensure_stage2_tables, sync_variant_calendar
        async with pool.acquire() as conn:
            service = AdminService(conn)
            await service.init_tables_and_seed()
            await ensure_game_restrictions(conn)
            await ensure_notification_tables(conn)
            await ensure_stage2_tables(conn)
            await sync_variant_calendar(conn)
    except Exception as e:
        print(f"Ошибка инициализации служебных таблиц: {e}")


async def init_db_pool() -> Optional[asyncpg.Pool]:
    """Инициализация пула подключений к PostgreSQL с защитой от сбоев сети и недоступности БД."""
    global pool
    try:
        pool = await asyncpg.create_pool(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD,
            database=settings.DB_NAME,
            min_size=1,
            max_size=10,
            timeout=5.0,
            command_timeout=10.0,
            server_settings={"timezone": "UTC"},
        )
        await init_kiosk_tables()
        await init_auth_tables()
        print(f"[PostgreSQL] Пул подключений успешно инициализирован ({settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME})")
        return pool
    except (asyncio.TimeoutError, TimeoutError) as e:
        pool = None
        print(f"[PostgreSQL] Превышено время ожидания подключения к БД ({settings.DB_HOST}:{settings.DB_PORT}): {e}")
        print("[PostgreSQL] Сервер запущен в автономном режиме. Параметры подключения к БД можно настроить в панели администратора.")
        return None
    except Exception as e:
        pool = None
        print(f"[PostgreSQL] Внимание: не удалось подключиться к базе данных ({settings.DB_HOST}:{settings.DB_PORT}): {e}")
        print("[PostgreSQL] Сервер запущен в автономном режиме. Параметры подключения к БД можно настроить в панели администратора.")
        return None


async def close_db_pool() -> None:
    """Закрытие пула при остановке сервера."""
    global pool
    if pool:
        try:
            await pool.close()
        except Exception as e:
            print(f"[PostgreSQL] Предупреждение при закрытии пула: {e}")
        finally:
            pool = None


async def restart_db_pool() -> asyncpg.Pool:
    """Горячая перезагрузка пула подключений к PostgreSQL с новыми параметрами settings."""
    global pool
    if pool:
        try:
            await pool.close()
        except Exception as e:
            print(f"Предупреждение при закрытии предыдущего пула: {e}")
        pool = None

    pool = await asyncpg.create_pool(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=settings.DB_NAME,
        min_size=1,
        max_size=10,
        timeout=5.0,
        command_timeout=10.0,
        server_settings={"timezone": "UTC"},
    )
    await init_kiosk_tables()
    await init_auth_tables()
    return pool


@asynccontextmanager
async def db_connection() -> AsyncGenerator[asyncpg.Connection, None]:
    global pool
    if pool is None:
        try:
            await init_db_pool()
        except Exception:
            pass
    if pool is None:
        raise HTTPException(
            status_code=503,
            detail="База данных временно недоступна. Проверьте параметры подключения к PostgreSQL в панели администратора.",
        )

    async with pool.acquire() as connection:
        yield connection

async def get_db_connection() -> AsyncGenerator[asyncpg.Connection, None]:
    """FastAPI dependency for endpoints that hold a connection through the request."""
    async with db_connection() as connection:
        yield connection
