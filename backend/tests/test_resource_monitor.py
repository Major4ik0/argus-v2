import asyncio
import os
import tempfile
import threading
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from backend.app.services import resource_monitor as metrics


class LinuxMetricsTests(unittest.TestCase):
    def test_thresholds_memory_and_swap(self):
        for value, expected in [(79.99, "ok"), (80, "warning"), (89.99, "warning"), (90, "critical")]:
            self.assertEqual(metrics.fill_status(value), expected)
        sample = metrics.host_memory("MemTotal: 100 kB\nMemAvailable: 10 kB\nSwapTotal: 0 kB\nSwapFree: 0 kB")
        self.assertEqual((sample["percent"], sample["status"], sample["swap_used_bytes"]), (90, "critical", 0))
        missing = metrics.host_memory("MemTotal: 100 kB")
        self.assertIsNone(missing["percent"])
        self.assertIsNone(missing["swap_used_bytes"])
        self.assertEqual(missing["status"], "unavailable")
        self.assertIsNone(metrics.cpu_topology("processor: 0\nmodel name: synthetic")["physical_cores"])
        self.assertFalse(metrics.disk_config('{"../etc": {}}')[1])

    def test_disks_deduplicate_device_and_do_not_fall_back_on_missing_mount(self):
        keys = ("a", "duplicate", "b", "missing")
        config = {key: {"name": key, "mount": "/" + key} for key in keys}
        table = [("/", metrics.DISK_ROOT / key, "ext4", "") for key in keys[:-1]]
        device = {"a": 1, "duplicate": 1, "b": 2}
        stats = {"a": (100, 25, 20, 4096), "b": (100, 9, 8, 4096)}

        def fake_statvfs(path):
            blocks, free, available, size = stats[path.name]
            return SimpleNamespace(f_blocks=blocks, f_bfree=free, f_bavail=available, f_frsize=size)

        with patch.object(Path, "stat", lambda path: SimpleNamespace(st_dev=device[path.name])), patch.object(
            os, "statvfs", fake_statvfs
        ):
            disks = metrics.disk_snapshots(config, table)
        self.assertEqual([disk["id"] for disk in disks], ["a", "b", "missing"])
        self.assertEqual([disk["status"] for disk in disks], ["ok", "critical", "unavailable"])
        self.assertEqual(disks[0]["available_bytes"], 81920)
        self.assertNotIn("total_bytes", disks[2])

    def test_cgroup_v2_ancestor_limits_and_unlimited(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            leaf = root / "argus"
            leaf.mkdir()
            (root / "cpu.max").write_text("125000 100000")
            (root / "memory.max").write_text("1024")
            (leaf / "cpu.max").write_text("200000 100000")
            (leaf / "memory.max").write_text("max")
            (leaf / "memory.current").write_text("832")
            table = [("/", root, "cgroup2", "")]
            sample = metrics.container_metrics(table, "0::/argus")
            self.assertEqual(sample["cpu_quota"]["value"], 1.25)
            self.assertEqual(sample["memory_limit"]["value"], 1024)
            self.assertEqual(sample["memory_status"], "warning")
            (root / "cpu.max").write_text("max 100000")
            (leaf / "cpu.max").write_text("max 100000")
            (root / "memory.max").write_text("max")
            sample = metrics.container_metrics(table, "0::/argus")
            self.assertEqual(sample["cpu_quota"]["status"], "unlimited")
            self.assertEqual(sample["memory_limit"]["status"], "unlimited")
            self.assertIsNone(sample["memory_percent"])

    def test_cgroup_v1_mounted_at_container_root(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "cpu.cfs_quota_us").write_text("50000")
            (root / "cpu.cfs_period_us").write_text("100000")
            (root / "memory.limit_in_bytes").write_text(str((1 << 63) - 4096))
            (root / "memory.usage_in_bytes").write_text("123456")
            table = [("/docker/id", root, "cgroup", "rw,cpu,cpuacct,memory")]
            sample = metrics.container_metrics(table, "2:cpu,cpuacct:/docker/id\n3:memory:/docker/id")
            self.assertEqual(sample["cpu_quota"]["value"], 0.5)
            self.assertEqual(sample["memory_limit"]["status"], "unlimited")
            self.assertEqual(sample["memory_used_bytes"], 123456)
            self.assertEqual(metrics.container_metrics([], "")["memory_limit"]["status"], "unavailable")


class ResourceCacheTests(unittest.IsolatedAsyncioTestCase):
    async def test_cancelled_client_does_not_cancel_shared_thread(self):
        monitor = metrics.ResourceMonitor()
        started = asyncio.Event()
        release = threading.Event()
        calls = 0
        loop = asyncio.get_running_loop()

        def collect():
            nonlocal calls
            calls += 1
            loop.call_soon_threadsafe(started.set)
            release.wait(5)
            return {"value": 42}

        with patch.object(monitor, "collect", collect):
            first = asyncio.create_task(monitor.get())
            await asyncio.wait_for(started.wait(), 2)
            others = [asyncio.create_task(monitor.get()) for _ in range(12)]
            first.cancel()
            try:
                with self.assertRaises(asyncio.CancelledError):
                    await first
            finally:
                release.set()
            result = await asyncio.gather(*others)
            self.assertEqual(calls, 1)
            self.assertTrue(all(item["sample"] == {"value": 42} for item in result))
            self.assertEqual((await monitor.get())["status"], "fresh")
            monitor.sample_time = time.monotonic() - 20
            self.assertEqual((await monitor.get())["status"], "stale")
            self.assertEqual(calls, 1)
            self.assertIsNone(monitor.pending)
