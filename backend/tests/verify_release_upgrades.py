"""Rehearse upgrades from the six tagged releases on disposable PostgreSQL."""
import asyncio
import io
import os
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path
from uuid import uuid4

import asyncpg

from backend.app.core.database import initialize_schema, validate_service_schema
from backend.app.services.admin_service import AdminService, token_digest
from backend.tests.benchmark_sessions import open_database
from backend.tests.test_schema_readiness import LEGACY_SCHEDULE

RELEASES = tuple(f"v2.2.6.{patch}" for patch in range(3, 9))
TOKEN = "fixture-legacy-token"
CREATE_LEGACY = '''
import asyncio
import os

import asyncpg

from app.services.admin_service import AdminService, token_digest
from app.services.game_restrictions import ensure_game_restrictions

async def main():
    conn = await asyncpg.connect(os.environ["ARGUS_TEST_DATABASE_URL"], database=os.environ["ARGUS_UPGRADE_DB"])
    try:
        try:
            await AdminService(conn).init_tables_and_seed()
        except asyncpg.UndefinedFunctionError:
            if os.environ["ARGUS_UPGRADE_VERSION"] != "v2.2.6.8" or await conn.fetchval(
                "SELECT to_regprocedure('pg_catalog.gen_random_uuid()') IS NOT NULL"
            ):
                raise
            print("reproduced legacy v2.2.6.8 missing UUID generator", flush=True)
        await ensure_game_restrictions(conn)
        await conn.execute("""
            INSERT INTO public.argus_users (username, full_name, role)
            VALUES ('release-fixture','Учётная запись стенда','user')
        """)
        await conn.execute("""
            INSERT INTO public.argus_sessions (token_hash, username, expires_at)
            VALUES ($1,'release-fixture',now()+interval '1 day')
        """, token_digest("fixture-legacy-token"))
        await conn.execute("""
            INSERT INTO public.argus_game_restrictions (kind,target,ip_from,ip_to,starts_at)
            VALUES ('ip','192.0.2.10','192.0.2.10','192.0.2.10',now())
        """)
    finally:
        await conn.close()

asyncio.run(main())
'''


async def main():
    dsn = os.environ["ARGUS_TEST_DATABASE_URL"]
    async with open_database(dsn) as owner:
        server = await owner.fetchval("SHOW server_version")
        for tag in RELEASES:
            name = "argus_release_upgrade_" + uuid4().hex
            await owner.execute(f'CREATE DATABASE "{name}"')
            try:
                async with open_database(dsn, database=name) as conn:
                    await conn.execute(LEGACY_SCHEDULE)
                    with tempfile.TemporaryDirectory(prefix="argus-tag-") as directory:
                        archive = subprocess.check_output(["git", "archive", tag, "backend/app"])
                        with tarfile.open(fileobj=io.BytesIO(archive)) as bundle:
                            bundle.extractall(directory, filter="data")
                        subprocess.run([sys.executable, "-c", CREATE_LEGACY], cwd=directory, check=True, env={
                            **os.environ, "PYTHONPATH": str(Path(directory) / "backend"),
                            "ARGUS_UPGRADE_DB": name, "ARGUS_UPGRADE_VERSION": tag,
                        })
                    before = await conn.fetchval("SELECT count(*) FROM public.argus_users")
                    await initialize_schema(conn)
                    await validate_service_schema(conn)
                    assert await conn.fetchval("SELECT count(*) FROM public.argus_users") == before
                    assert await AdminService(conn).resolve_session(TOKEN) == "release-fixture"
                    assert await conn.fetchval("SELECT public_id IS NOT NULL FROM public.argus_sessions WHERE token_hash=$1",
                                               token_digest(TOKEN))
                    assert await conn.fetchval("SELECT lastname FROM public.people WHERE mid=1") == "Тест"
                    assert await conn.fetchval("SELECT value FROM public.kiosk_settings WHERE key='camera_source'") == "synthetic"
                    assert await conn.fetchval("""
                        SELECT EXISTS(SELECT 1 FROM public.argus_game_restrictions
                        WHERE target='192.0.2.10' AND network_scope IS NULL AND enabled)
                    """)
                    print(f"{tag} -> 2.2.6.9 on PostgreSQL {server}: passed", flush=True)
            finally:
                await owner.execute(f'DROP DATABASE "{name}"')


if __name__ == "__main__":
    asyncio.run(main())
