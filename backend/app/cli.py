from .core.time_format import format_local_timestamp
# backend/app/cli.py
# -*- coding: utf-8 -*-
"""
Консольная утилита управления безопасностью АРГУС.
Запуск из директории backend/:
  python -m app.cli get-root-code
"""
import argparse
import asyncio
import sys

import asyncpg

from .core.config import settings
from .services.admin_service import AdminService


async def _cmd_get_root_code(ttl_seconds: int, target_username: str | None) -> int:
    conn = await asyncpg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        database=settings.DB_NAME,
    )
    try:
        service = AdminService(conn)
        await service.init_tables_and_seed()
        code, expires_at = await service.create_root_code(
            ttl_seconds=ttl_seconds,
            created_by="cli",
            target_username=target_username,
        )
        exp_local = format_local_timestamp(expires_at, "%Y-%m-%d %H:%M:%S %Z")
        print("\n============================================================")
        print("  АРГУС — Одноразовый код подтверждения назначения роли ROOT")
        print("============================================================")
        print(f"  Код подтверждения : {code}")
        print(f"  Действует до      : {exp_local} ({ttl_seconds // 60} мин)")
        if target_username:
            print(f"  Целевой логин     : {target_username.strip().lower()}")
        else:
            print("  Целевой логин     : любой пользователь (одноразово)")
        print("  Важно             : код одноразовый и действует только 1 раз.")
        print("============================================================\n")
        return 0
    finally:
        await conn.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description="Утилита администратора АРГУС")
    sub = parser.add_subparsers(dest="command", required=True)

    root_code_cmd = sub.add_parser(
        "get-root-code",
        help="Сгенерировать одноразовый код подтверждения для назначения роли root",
    )
    root_code_cmd.add_argument(
        "--ttl",
        type=int,
        default=600,
        help="Время жизни кода в секундах (по умолчанию 600 = 10 минут)",
    )
    root_code_cmd.add_argument(
        "--user",
        dest="target_user",
        default=None,
        help="Опциональная привязка кода к конкретному логину",
    )

    args = parser.parse_args(argv)
    if args.command == "get-root-code":
        return asyncio.run(_cmd_get_root_code(max(60, args.ttl), args.target_user))
    return 1


if __name__ == "__main__":
    sys.exit(main())
