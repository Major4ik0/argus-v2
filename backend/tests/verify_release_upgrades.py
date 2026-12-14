"""Rehearse upgrades from seven tagged releases on disposable PostgreSQL."""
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

RELEASES = tuple(f"v2.2.6.{patch}" for patch in range(3, 10))
CURRENT = Path("VERSION").read_text().strip()
TOKEN = "fixture-legacy-token"
CREATE_LEGACY = '''
import asyncio
import os

import asyncpg

from app.services.admin_service import AdminService, token_digest
from app.services.game_restrictions import ensure_game_restrictions

async def main():
    conn = await asyncpg.connect(os.environ["ARGUS_TEST_DATABASE_URL"], database=os.environ["ARGUS_UPGRADE_DB"])
    tag = os.environ["ARGUS_UPGRADE_VERSION"]
    legacy_network = tag == "v2.2.6.9" and conn.get_server_version().major == 9
    try:
        try:
            if tag == "v2.2.6.9":
                from app.core.database import initialize_schema
                await initialize_schema(conn)
            else:
                await AdminService(conn).init_tables_and_seed()
        except asyncpg.PostgresError as exc:
            missing_uuid = tag == "v2.2.6.8" and exc.sqlstate == "42883" and "gen_random_uuid" in str(exc)
            old_syntax = (
                conn.get_server_version().major == 9 and tag in ("v2.2.6.7", "v2.2.6.8", "v2.2.6.9")
                and exc.sqlstate == "42601" and any(word in str(exc) for word in ('"GENERATED"', '"FUNCTION"'))
            )
            if not (missing_uuid or old_syntax):
                raise
            print(f"reproduced {tag} on PostgreSQL {conn.get_settings().server_version}: {exc.sqlstate} {exc}", flush=True)
        if not legacy_network:
            await ensure_game_restrictions(conn)
        if os.environ.get("ARGUS_UPGRADE_BASE_ONLY"):
            return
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
        if tag == "v2.2.6.9" and conn.get_server_version().major >= 12:
            await conn.execute("""
                INSERT INTO public.argus_named_networks (name, prefix, changed_by)
                VALUES ('release-network','198.51.100.0/24','release-fixture');
                INSERT INTO public.argus_game_restrictions (kind,target,ip_from,ip_to,starts_at,network_scope,reason)
                VALUES ('ip','198.51.100.0/24','198.51.100.0','198.51.100.255',now(),'journal','release-fixture');
            """)
    finally:
        await conn.close()

asyncio.run(main())
'''


def run_tag(tag, database, *, base_only=False):
    with tempfile.TemporaryDirectory(prefix="argus-tag-") as directory:
        archive = subprocess.check_output(["git", "archive", tag, "backend/app"])
        with tarfile.open(fileobj=io.BytesIO(archive)) as bundle:
            bundle.extractall(directory, filter="data")
        subprocess.run([sys.executable, "-c", CREATE_LEGACY], cwd=directory, check=True, env={
            **os.environ, "PYTHONPATH": str(Path(directory) / "backend"),
            "ARGUS_UPGRADE_DB": database, "ARGUS_UPGRADE_VERSION": tag,
            "ARGUS_UPGRADE_BASE_ONLY": "1" if base_only else "",
        })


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
                    if owner.get_server_version().major == 9 and tag in RELEASES[4:]:
                        # The last tag whose full auth schema starts on PostgreSQL 9.6
                        # supplies the existing tables for a failed attempt at a newer tag.
                        run_tag("v2.2.6.6", name, base_only=True)
                    run_tag(tag, name)
                    digest = token_digest(TOKEN)
                    identifier = await conn.fetchval("""
                        SELECT to_jsonb(s)->>'public_id' FROM public.argus_sessions s WHERE token_hash=$1
                    """, digest)
                    before = await conn.fetchval("SELECT count(*) FROM public.argus_users")
                    network = await conn.fetchval("SELECT to_regclass('public.argus_named_networks') IS NOT NULL")
                    await initialize_schema(conn)
                    await validate_service_schema(conn)
                    await initialize_schema(conn)
                    assert await conn.fetchval("SELECT count(*) FROM public.argus_users") == before
                    assert await AdminService(conn).resolve_session(TOKEN) == "release-fixture"
                    current_id = await conn.fetchval("SELECT public_id::text FROM public.argus_sessions WHERE token_hash=$1", digest)
                    assert current_id and (identifier is None or identifier == current_id)
                    assert await conn.fetchval("SELECT lastname FROM public.people WHERE mid=1") == "Тест"
                    assert await conn.fetchval("SELECT s_year_id FROM public.nnz_schedule_variants WHERE sh_var_id=1") == 35
                    assert await conn.fetchval("SELECT value FROM public.kiosk_settings WHERE key='camera_source'") == "synthetic"
                    assert await conn.fetchval("""
                        SELECT EXISTS(SELECT 1 FROM public.argus_game_restrictions
                        WHERE target='192.0.2.10' AND network_scope IS NULL AND enabled)
                    """)
                    if network:
                        assert await conn.fetchval("SELECT id FROM public.argus_named_networks WHERE name='release-network'") == 1
                        assert await conn.fetchval("""
                            SELECT EXISTS (SELECT 1 FROM public.argus_game_restrictions
                            WHERE network_scope='journal' AND reason='release-fixture' AND enabled)
                        """)
                        assert await conn.fetchval("""
                            INSERT INTO public.argus_named_networks (name, prefix, changed_by)
                            VALUES ('hotfix-network','203.0.113.0/24','release-fixture') RETURNING id
                        """) == 2
                    print(f"{tag} -> {CURRENT} on PostgreSQL {server}: passed", flush=True)
            finally:
                await owner.execute(f'DROP DATABASE "{name}"')


if __name__ == "__main__":
    asyncio.run(main())
