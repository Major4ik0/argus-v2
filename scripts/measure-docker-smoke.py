#!/usr/bin/env python3
"""Measure the application container while a separate container drives load."""
import json
import subprocess
import sys
import time
from pathlib import Path

SAMPLE = """
import json, time
from pathlib import Path

def counters():
    cgroup = Path("/sys/fs/cgroup")
    usage = dict(line.split() for line in (cgroup / "cpu.stat").read_text().splitlines())
    return time.monotonic(), int(usage["usage_usec"]), int((cgroup / "memory.current").read_text())

previous_time, previous_cpu, _ = counters()
ram, cpu = [], []
for _ in range(6):
    time.sleep(1)
    now, used, memory = counters()
    ram.append(memory)
    cpu.append((used - previous_cpu) / ((now - previous_time) * 10000))
    previous_time, previous_cpu = now, used
print(json.dumps({
    "ram_mean_bytes": round(sum(ram) / len(ram)), "ram_peak_sample_bytes": max(ram),
    "cpu_mean_percent_one_core": round(sum(cpu) / len(cpu), 2),
    "cpu_peak_percent_one_core": round(max(cpu), 2),
}))
"""
LOAD = """
from concurrent.futures import ThreadPoolExecutor
from itertools import cycle
from time import monotonic, sleep
from urllib.request import build_opener, ProxyHandler
import sys

origin = sys.argv[1]
paths = ("/", "/api/v1/time", "/api/v1/health", "/api/v1/admin/settings",
         "/api/v1/kiosk/settings", "/kafedra/api/auth/mode")

def get(path):
    with build_opener(ProxyHandler({})).open(origin + path, timeout=5) as response:
        assert response.status == 200 and response.read()

get("/api/v1/health")
print("READY", flush=True)
started = monotonic()
with ThreadPoolExecutor(max_workers=4) as executor:
    work = []
    for index, path in zip(range(240), cycle(paths)):
        sleep(max(0, started + index / 20 - monotonic()))
        work.append(executor.submit(get, path))
    for job in work:
        job.result()
print("240", flush=True)
"""


def measure(app):
    return json.loads(subprocess.check_output(["docker", "exec", app, "python", "-c", SAMPLE], text=True))


def main():
    app, image, network, startup, output, postgres, rtsp = sys.argv[1:]
    time.sleep(3)
    idle = measure(app)
    driver = subprocess.Popen(
        ["docker", "run", "--pull", "never", "--rm", "--name", app + "-load", "--network", network,
         "--entrypoint", "python", image, "-u", "-c", LOAD, f"http://{app}:8000"],
        stdout=subprocess.PIPE, text=True,
    )
    try:
        if driver.stdout.readline().strip() != "READY":
            raise RuntimeError("The smoke load container did not reach the application")
        time.sleep(2)
        loaded = measure(app)
        if driver.poll() is not None:
            raise RuntimeError("The workload stopped before the sampling window ended")
        lines, _ = driver.communicate(timeout=30)
        if driver.returncode or lines.strip() != "240":
            raise RuntimeError("The smoke workload did not complete all 240 HTTP requests")
    finally:
        if driver.poll() is None:
            subprocess.run(["docker", "rm", "-f", app + "-load"], check=False, stdout=subprocess.DEVNULL)
            driver.wait()
    fixtures = {
        tag: subprocess.check_output(["docker", "image", "inspect", "--format", "{{.Id}}", tag], text=True).strip()
        for tag in (postgres, rtsp)
    }
    summary = {"startup_ms": int(startup), "idle": idle, "load": loaded, "fixture_image_ids": fixtures}
    Path(output).write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary), flush=True)


if __name__ == "__main__":
    main()
