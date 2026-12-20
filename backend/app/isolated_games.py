"""Portal clients for isolated game containers. The portal never mounts a Docker socket."""
import asyncio
import json
import os
import socket
from pathlib import Path

import httpx

MODE = os.environ.get("ARGUS_GAME_MODE", "embedded")
if MODE not in ("isolated", "embedded"):
    raise RuntimeError("Unknown ARGUS_GAME_MODE")
ISOLATED = MODE == "isolated"


def endpoint(game, name):
    return str(Path("/run/argus-games") / game / name)


def transport(game):
    if ISOLATED:
        return httpx.AsyncHTTPTransport(uds=endpoint(game, "http"), trust_env=False)
    return None


class Lease:
    """Process-like lifecycle for the existing restart, drain and health supervisors."""
    pid = None  # The child belongs to a different PID namespace.

    def __init__(self, reader, writer):
        self.writer = writer
        self.returncode = None
        self.finished = asyncio.create_task(self._watch(reader))

    @classmethod
    async def start(cls, game, key, ttl=0):
        reader, writer = await asyncio.open_unix_connection(endpoint(game, "control"))
        try:
            writer.write(f"{key} {int(ttl)}\n".encode())
            await writer.drain()
            if await asyncio.wait_for(reader.readexactly(3), 9) != b"ok\n":
                raise OSError("Game refused start")
            return cls(reader, writer)
        except (asyncio.IncompleteReadError, ValueError) as error:
            writer.close()
            raise OSError("Game offline") from error
        except BaseException:
            writer.close()
            raise

    async def _watch(self, reader):
        try:
            await reader.read(1)
        except OSError:
            pass
        finally:
            self.writer.close()
            self.returncode = 0

    async def wait(self):
        await asyncio.shield(self.finished)
        return self.returncode

    def terminate(self):
        self.writer.close()

    kill = terminate


def _request(game, command, limit, timeout):
    """Bounded, read-only snapshot. Never open game-controlled paths or SQLite in the portal."""
    try:
        with socket.socket(socket.AF_UNIX) as client:
            client.settimeout(timeout)
            client.connect(endpoint(game, "control"))
            client.sendall(command)
            with client.makefile("rb") as stream:
                raw = stream.read(limit + 1)
        if len(raw) > limit:
            raise ValueError()
        rows = json.loads(raw)
        if not isinstance(rows, list):
            return []
        return [r for r in rows if isinstance(r, list) and len(r) == 4 and
                all(type(n) is int and abs(n) <= 2**53 for n in r[1:])]
    except (OSError, ValueError, RecursionError):
        return []


def ratings(game):
    return [r for r in _request(game, b"ratings\n", 4 * 1024 * 1024, 2)
            if isinstance(r[0], str) and len(r[0]) <= 100]


def process_stats(game):
    return [r for r in _request(game, b"metrics\n", 16384, 0.3)
            if type(r[0]) is bool and min(r[1:]) >= 0]
