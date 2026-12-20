"""One bounded sample per interval. RSS includes shared mappings per process."""

import asyncio
from collections import deque
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

from . import game_manager as gm
from . import isolated_games

cg = Path("/sys/fs/cgroup")
previous = {}


def number(*paths):
    for path in paths:
        try:
            return int((cg / path).read_text().split()[0])
        except (OSError, ValueError, IndexError):
            continue


def cpu(key, total, now, cores):
    old = previous.get(key)
    previous[key] = (total, now)
    if old and total >= old[0] and now > old[1]:
        return round(100 * (total - old[0]) / (now - old[1]) / cores, 2)


def sample(pids):
    now = time.monotonic()
    cores = len(os.sched_getaffinity(0))
    quota = number("cpu.max", "cpu/cpu.cfs_quota_us", "cpu,cpuacct/cpu.cfs_quota_us")
    period = number("cpu/cpu.cfs_period_us", "cpu,cpuacct/cpu.cfs_period_us")
    if quota and quota > 0:
        if not period:
            period = int((cg / "cpu.max").read_text().split()[1])
        cores = min(cores, quota / period)
    used = number("memory.current", "memory/memory.usage_in_bytes")
    limit = number("memory.max", "memory/memory.limit_in_bytes")
    if limit and limit >= 2**60:
        limit = None
    usage = number("cpuacct/cpuacct.usage", "cpu,cpuacct/cpuacct.usage")
    if usage is None and (cg / "cpu.stat").exists():
        for line in (cg / "cpu.stat").read_text().splitlines():
            if line.startswith("usage_usec "):
                usage = int(line.split()[1]) * 1000
    out = dict(
        cores=cores,
        used=used,
        limit=limit,
        available=limit - used if limit and used is not None else None,
        ram=round(100 * used / limit, 2) if limit and used is not None else None,
        cpu=cpu("container", usage / 1e9, now, cores) if usage is not None else None,
    )
    ticks = os.sysconf("SC_CLK_TCK")
    groups = {}
    for path in Path("/proc").glob("[0-9]*/stat"):
        try:
            fields = path.read_text().rsplit(")", 1)[1].split()
            pid = int(path.parent.name)
            for name, leader in pids.items():
                if not leader or not (
                    pid == leader or (name != "app" and int(fields[2]) == leader)
                ):
                    continue
                names = [name]
                if name == "cs" and pid != leader:
                    names.append("dedicated")
                for group in names:
                    data = groups.setdefault(
                        group, dict(count=0, rss=0, seconds=0, fd=0)
                    )
                    data["count"] += 1
                    data["rss"] += int(fields[21]) * os.sysconf("SC_PAGE_SIZE")
                    data["seconds"] += (int(fields[11]) + int(fields[12])) / ticks
                    data["fd"] += len(list((path.parent / "fd").iterdir()))
        except (OSError, ValueError, IndexError):
            continue
    if isolated_games.ISOLATED:
        for game in gm.games:
            for child, rss, used_ticks, fd in isolated_games.process_stats(game):
                names = [game, "dedicated"] if game == "cs" and child else [game]
                for name in names:
                    data = groups.setdefault(name, dict(count=0, rss=0, seconds=0, fd=0))
                    data["count"] += 1
                    data["rss"] += rss
                    data["seconds"] += used_ticks / ticks
                    data["fd"] += fd
    for name, row in groups.items():
        row["cpu"] = cpu(name, row.pop("seconds"), now, cores)
    return dict(out, processes=groups)


class Protection:
    high = None
    stable = None
    alerts = set()
    required = frozenset()

    def check(self, m, now):
        p = gm.settings.guard
        alerts = set()
        high = False
        low = True
        for key in ("cpu", "ram", "loop_ms"):
            v = m.get(key)
            if v is None:
                continue
            recover, warn, limit, *critical = (80, 120, 200, 400) if key == "loop_ms" else getattr(p, key)
            if v >= limit:
                high = True
                self.required = self.required | {key}
            low &= v <= recover
            if v >= warn:
                alerts.add("Задержка" if key=="loop_ms" else key.upper())
            if critical and v >= critical[0]:
                alerts.add("Критическая нагрузка")
        for title in alerts - self.alerts:
            for g in gm.games:
                gm.event(g, title)
        self.alerts = alerts
        m["warnings"] = sorted(alerts)
        self.high = (self.high or now) if high and p.enabled else None
        self.stable = (
            (self.stable or now)
            if low
            and self.required
            and all(m.get(k) is not None for k in self.required)
            else None
        )
        before = gm.limited.copy()
        if (
            not p.enabled
            or p.mode == "warn"
            or (self.stable and now - self.stable >= p.stable)
        ):
            gm.limited.clear()
            self.required = frozenset()
            self.stable = None
        elif self.high and now - self.high >= p.duration:
            gm.limited.add(p.first)
            if now - self.high >= 2 * p.duration or p.first not in gm.clients:
                gm.limited.update(gm.games)
        for g in before ^ gm.limited:
            gm.event(g, "Защита" if g in gm.limited else "Снятие ограничений")


lag = deque(maxlen=80)


async def measure_loop():
    while True:
        start = time.monotonic()
        await asyncio.sleep(.25)
        lag.append(max(0, round((time.monotonic()-start-.25)*1000, 2)))


async def monitor():
    guard = Protection()
    while True:
        try:
            m = await asyncio.to_thread(
                sample,
                dict(app=os.getpid(), **{g: s.get("pid") for g, s in gm.state.items()}),
            )
            if len(lag) >= 20:
                m["loop_ms"] = sorted(lag)[(95*len(lag)-1)//100]
            guard.check(m, time.monotonic())
            gm.metrics = m
        except (OSError, ValueError, IndexError):
            gm.metrics = {}
        await asyncio.sleep(gm.settings.guard.interval)


@asynccontextmanager
async def lifespan():
    sampler = asyncio.create_task(measure_loop())
    task = asyncio.create_task(monitor())
    try:
        yield
    finally:
        task.cancel()
        sampler.cancel()
        await asyncio.gather(task, sampler, return_exceptions=True)
        gm.close_audit()


class PortalPriority:
    """Yield polling slots during portal bursts. Stream lifetimes never hold slots."""

    def __init__(self, app):
        self.app = app
        self.active = 0
        self.available = asyncio.Event()
        self.available.set()
        self.polls = asyncio.Semaphore(3)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        path = scope["path"]
        if path in ("/tavern/api/state", "/tavern/cs/lobby") and (
            path.endswith("/state") or scope["method"] == "GET"
        ):
            # Check priority at admission, including pollers already queued.
            deadline = time.monotonic() + .12
            async with self.polls:
                await asyncio.sleep(0)
                if self.active:
                    try:
                        async with asyncio.timeout(max(0, deadline - time.monotonic())):
                            await self.available.wait()
                    except TimeoutError:
                        pass
                return await self.app(scope, receive, send)
        if not path.startswith("/api/v1/"):
            return await self.app(scope, receive, send)

        self.active += 1
        if self.active >= 2:
            self.available.clear()
        pending = True

        def release():
            nonlocal pending
            if pending:
                pending = False
                self.active -= 1
                if self.active < 2:
                    self.available.set()

        async def respond(message):
            if message["type"] == "http.response.start":
                release()
            await send(message)

        try:
            return await self.app(scope, receive, respond)
        finally:
            release()
