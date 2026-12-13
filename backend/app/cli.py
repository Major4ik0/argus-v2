"""ARGUS server console tools."""
import argparse
import asyncio
import json
import sys
from uuid import UUID

import asyncpg

from .core.config import settings
from .core.time_format import format_local_timestamp
from .services.protected_config import canonical_config
from .services.secure_approval import CONFIG_TARGETS, USER_ACTIONS, ApprovalDenied, issue


async def generate(args):
    action = "grant_root" if args.command == "get-root-code" else args.action
    if args.command == "get-root-code":
        target = args.user
    elif action in USER_ACTIONS:
        target = args.target
    else:
        target = CONFIG_TARGETS[action]
    if not target:
        raise ValueError("Укажите целевой логин")
    params = canonical_config(action, json.load(sys.stdin)) if action in CONFIG_TARGETS else None
    if action == "end_root_session":
        scope = args.session
        if not scope:
            raise ValueError("Укажите сессию или all")
        params = {"session": scope if scope == "all" else str(UUID(scope))}
    conn = await asyncpg.connect(
        host=settings.DB_HOST, port=settings.DB_PORT, user=settings.DB_USER, password=settings.DB_PASSWORD,
        database=settings.DB_NAME, timeout=5,
    )
    try:
        async with conn.transaction():
            code, expires = await issue(conn, args.actor, action, target, params, ttl=args.ttl)
    finally:
        await conn.close()
    print(code)
    print("Действует до", format_local_timestamp(expires, "%Y-%m-%d %H:%M:%S %Z"))
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    legacy = sub.add_parser("get-root-code", help="Подтверждение назначения ROOT")
    legacy.add_argument("--user", required=True)
    approval = sub.add_parser("get-approval-code", help="Подтверждение критического действия")
    approval.add_argument("--action", required=True, choices=sorted(USER_ACTIONS | CONFIG_TARGETS.keys()))
    approval.add_argument("--target")
    approval.add_argument("--session", help="Публичный UUID или all для end_root_session")
    for command in (legacy, approval):
        command.add_argument("--actor", required=True, help="Логин инициатора ROOT")
        command.add_argument("--ttl", type=int, default=300, help="Срок действия в секундах")
    args = parser.parse_args(argv)
    try:
        return asyncio.run(generate(args))
    except (ApprovalDenied, ValueError, KeyError, TypeError, OSError, asyncpg.PostgresError):
        print("Код не выпущен. Проверьте действие, параметры, активный ROOT и подключение к БД.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
