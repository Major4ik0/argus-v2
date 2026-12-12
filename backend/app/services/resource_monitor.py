"""Linux resource snapshots. All filesystem reads run in a worker thread."""

import asyncio
import json
import logging
import os
import platform
import re
import shlex
import time
from pathlib import Path

from ..core.time_format import time_snapshot

logger = logging.getLogger(__name__)
CACHE_SECONDS = 5
STALE_SECONDS = 15
DISK_ROOT = Path("/run/argus-disks")
HOST_RELEASE = Path("/run/argus-monitor/os-release")


def read(path):
    try:
        return Path(path).read_text()
    except OSError:
        return ""


def integer(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def fields(text, separator):
    return dict(line.split(separator, 1) for line in text.splitlines() if separator in line)


def decode_mount(value):
    return re.sub(r"\\([0-7]{3})", lambda match: chr(int(match[1], 8)), value)


def mounts(text):
    for line in text.splitlines():
        left, sep, right = line.partition(" - ")
        parts, fs = left.split(), right.split()
        if sep and len(parts) >= 6 and len(fs) >= 3:
            yield decode_mount(parts[3]), Path(decode_mount(parts[4])), fs[0], fs[2]


def disk_config(raw):
    try:
        config = json.loads(raw)
        if not isinstance(config, dict):
            raise ValueError
        for key, details in config.items():
            if (not re.fullmatch(r"[a-zA-Z0-9_-]+", key) or not isinstance(details, dict)
                    or not isinstance(details.get("name"), str) or not details["name"].strip()
                    or not isinstance(details.get("mount"), str) or not details["mount"].startswith("/")):
                raise ValueError
        return config, True
    except (TypeError, ValueError):
        logger.warning("Invalid ARGUS_MONITOR_DISKS configuration")
        return {}, False


def fill_status(percent):
    if percent >= 90:
        return "critical"
    if percent >= 80:
        return "warning"
    return "ok"


def disk_snapshots(config, mount_table):
    filesystem_types = {path: kind for _, path, kind, _ in mount_table}
    result = []
    devices = set()
    for key, details in config.items():
        path = DISK_ROOT / key
        entry = {"id": key, "name": details["name"], "mount_point": details["mount"],
                 "filesystem": filesystem_types.get(path), "status": "unavailable"}
        try:
            if entry["filesystem"] is None:
                raise OSError("Mount missing")
            device = path.stat().st_dev
            if device in devices:
                continue
            usage = os.statvfs(path)
            if not usage.f_blocks:
                raise OSError("Capacity missing")
            total = usage.f_blocks * usage.f_frsize
            used = (usage.f_blocks - usage.f_bfree) * usage.f_frsize
            available = usage.f_bavail * usage.f_frsize
            # Same denominator as df: reserved blocks are unavailable to regular users.
            percent = 100 * used / (used + available) if used + available else 100
            entry.update(total_bytes=total, used_bytes=used, available_bytes=available,
                         percent=round(percent, 2), status=fill_status(percent))
            devices.add(device)
        except OSError:
            pass
        result.append(entry)
    return result


def cgroup_dirs(mount_table, memberships, controller):
    for root, target, kind, options in mount_table:
        if kind == "cgroup2":
            member = memberships.get("")
        elif kind == "cgroup" and controller in options.split(","):
            member = memberships.get(controller)
        else:
            continue
        if member is None:
            continue
        if member == "/" or member == root:
            leaf = target
        elif root == "/" or member.startswith(root.rstrip("/") + "/"):
            leaf = target / member[len(root):].lstrip("/")
        else:
            continue
        if ".." in leaf.parts:
            continue
        yield kind, leaf, [leaf, *(parent for parent in leaf.parents if parent.is_relative_to(target))]


def cpu_quota(kind, path):
    if kind == "cgroup2":
        parts = read(path / "cpu.max").split()
        if len(parts) != 2:
            return None
        quota, period = (-1 if parts[0] == "max" else integer(parts[0])), integer(parts[1])
    else:
        quota = integer(read(path / "cpu.cfs_quota_us"))
        period = integer(read(path / "cpu.cfs_period_us"))
    if quota is None or not period:
        return None
    return -1 if quota == -1 else quota / period


def memory_limit(kind, path):
    if kind == "cgroup2":
        value = read(path / "memory.max").strip()
        return -1 if value == "max" else integer(value)
    value = integer(read(path / "memory.limit_in_bytes"))
    # Linux cgroup v1 represents unlimited as LONG_MAX rounded down to a page.
    return -1 if value is not None and value >= 1 << 60 else value


def limit_state(values):
    limits = [value for value in values if value is not None and value >= 0]
    if limits:
        return {"status": "limited", "value": min(limits)}
    return {"status": "unlimited" if -1 in values else "unavailable", "value": None}


def container_metrics(mount_table, membership):
    members = {}
    for line in membership.splitlines():
        parts = line.split(":", 2)
        if len(parts) == 3:
            members.update(dict.fromkeys(parts[1].split(","), parts[2]))
    quotas = []
    limits = []
    used = None
    for kind, _, parents in cgroup_dirs(mount_table, members, "cpu"):
        quotas.extend(cpu_quota(kind, path) for path in parents)
    for kind, leaf, parents in cgroup_dirs(mount_table, members, "memory"):
        limits.extend(memory_limit(kind, path) for path in parents)
        path = leaf / ("memory.current" if kind == "cgroup2" else "memory.usage_in_bytes")
        if used is None:
            used = integer(read(path))
    try:
        logical = len(os.sched_getaffinity(0))
    except (AttributeError, OSError):
        logical = None
    limit = limit_state(limits)
    percent = 100 * used / limit["value"] if used is not None and limit["value"] else None
    return {"logical_cores": logical, "cpu_quota": limit_state(quotas), "memory_limit": limit,
            "memory_used_bytes": used, "memory_percent": round(percent, 2) if percent is not None else None,
            "memory_status": fill_status(percent) if percent is not None else "unavailable"}


def cpu_topology(text):
    entries = [fields(block, ":") for block in text.strip().split("\n\n")]
    entries = [{key.strip(): value.strip() for key, value in entry.items()} for entry in entries]
    processors = [entry for entry in entries if "processor" in entry]
    models = sorted({entry["model name"] for entry in processors if entry.get("model name")})
    cores = {(entry.get("physical id"), entry.get("core id")) for entry in processors}
    physical = len(cores) if cores and all(all(pair) for pair in cores) else None
    return {"model": " / ".join(models) or None, "logical_cores": len(processors) or None,
            "physical_cores": physical}


def host_memory(text):
    sizes = {key: integer(value.strip().removesuffix(" kB")) for key, value in fields(text, ":").items()}
    total = sizes.get("MemTotal")
    available = sizes.get("MemAvailable")
    swap_total, swap_free = sizes.get("SwapTotal"), sizes.get("SwapFree")
    used = total - available if total and available is not None and 0 <= available <= total else None
    swap_used = swap_total - swap_free if swap_total is not None and swap_free is not None else None
    percent = 100 * used / total if used is not None else None
    return {"total_bytes": total * 1024 if total is not None else None,
            "available_bytes": available * 1024 if available is not None else None,
            "used_bytes": used * 1024 if used is not None else None,
            "percent": round(percent, 2) if percent is not None else None,
            "status": fill_status(percent) if percent is not None else "unavailable",
            "swap_total_bytes": swap_total * 1024 if swap_total is not None else None,
            "swap_used_bytes": swap_used * 1024 if swap_used is not None else None}


def os_release(path):
    value = fields(read(path), "=").get("PRETTY_NAME")
    if value:
        try:
            return " ".join(shlex.split(value)) or None
        except ValueError:
            pass
    return None


class ResourceMonitor:
    def __init__(self):
        self.disks, self.valid_config = disk_config(os.environ.get("ARGUS_MONITOR_DISKS", "{}"))
        self.app_started = time.monotonic()
        self.previous_cpu = None
        self.topology = None
        self.snapshot = None
        self.sample_time = 0.0
        self.next_attempt = 0.0
        self.pending = None

    def collect(self):
        stat = read("/proc/stat").splitlines()
        cpu = next((line.split()[1:9] for line in stat if line.startswith("cpu ")), [])
        ticks = [integer(value) for value in cpu]
        cpu_percent = None
        if len(ticks) == 8 and all(value is not None for value in ticks):
            total = sum(ticks)
            idle = ticks[3] + ticks[4]
            if self.previous_cpu:
                last_total, last_idle = self.previous_cpu
                elapsed, inactive = total - last_total, idle - last_idle
                if elapsed > 0 and 0 <= inactive <= elapsed:
                    cpu_percent = round(100 * (elapsed - inactive) / elapsed, 2)
            self.previous_cpu = total, idle
        else:
            self.previous_cpu = None
        # btime is wall-clock epoch of the Linux kernel boot. /proc/uptime can
        # be offset by a container time namespace.
        boot = next((integer(line[6:]) for line in stat if line.startswith("btime ")), None)
        try:
            load = list(os.getloadavg())
        except OSError:
            load = None
        if self.topology is None:
            self.topology = cpu_topology(read("/proc/cpuinfo"))
        table = list(mounts(read("/proc/self/mountinfo")))
        return {
            "host": {
                "cpu": {**self.topology, "percent": cpu_percent, "load": load},
                "memory": host_memory(read("/proc/meminfo")),
                "os": os_release(HOST_RELEASE),
                "architecture": platform.machine() or None,
                "kernel": platform.release() or None,
                "uptime_seconds": int(time.time() - boot) if boot and boot <= time.time() else None,
            },
            "container": {"os": os_release("/etc/os-release"),
                          **container_metrics(table, read("/proc/self/cgroup"))},
            "disks": disk_snapshots(self.disks, table),
            "disk_config_valid": self.valid_config,
            "app_uptime_seconds": int(time.monotonic() - self.app_started),
            "clock": time_snapshot(),
        }

    async def refresh(self):
        try:
            snapshot = await asyncio.to_thread(self.collect)
            self.sample_time = time.monotonic()
            self.snapshot = snapshot
        except Exception:
            logger.exception("ARGUS resource collection failed")
        finally:
            self.next_attempt = time.monotonic() + CACHE_SECONDS
            self.pending = None

    async def get(self):
        if self.pending is None and time.monotonic() >= self.next_attempt:
            self.pending = asyncio.create_task(self.refresh())
        if self.pending and (self.snapshot is None or time.monotonic() - self.sample_time < STALE_SECONDS):
            try:
                await asyncio.wait_for(asyncio.shield(self.pending), timeout=1)
            except TimeoutError:
                pass
        if self.snapshot is None:
            return {"status": "unavailable", "sample": None}
        age = time.monotonic() - self.sample_time
        return {"status": "stale" if age >= STALE_SECONDS else "fresh",
                "age_seconds": round(age, 2), "sample": self.snapshot}


resource_monitor = ResourceMonitor()
