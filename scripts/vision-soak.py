"""Disposable internal smoke network only. No images or personal data written."""
import asyncio
import json
import sys
import time

import httpx

host, seconds = sys.argv[1:]
assert host.startswith("argus-smoke-") and host.endswith("-app")
duration = int(seconds)


async def main():
    async with httpx.AsyncClient(base_url=f"http://{host}:8000",trust_env=False,
                                 cookies={"argus_session":"smoke-root-token"},timeout=30) as client:
        async def sample(path):
            result = await client.get(path)
            result.raise_for_status()
            return result.json()

        async def viewer(i):
            async with client.stream("GET","/journal/video_feed") as response:
                response.raise_for_status()
                async for part in response.aiter_bytes():
                    counts[i] += part.count(b"--frame")
            raise RuntimeError("Ended early")

        for n in (1,4,8):
            counts = [0]*n
            start = time.monotonic()
            runtime = duration if n==8 else 10
            tasks = [asyncio.create_task(viewer(i)) for i in range(n)]
            try:
                for attempt in range(45):
                    await asyncio.sleep(1)
                    first = await sample("/journal/api/status")
                    if min(counts) >= 3 and first["subscribers"] == n:
                        break
                    if attempt % 5 == 0:
                        print("warming", first["source_metrics"], first["reader_alive"], counts, flush=True)
                else:
                    raise RuntimeError("No fresh frames during warmup")
                start = time.monotonic()
                initial = min(counts)
                assert first["shared_camera"] and first["subscribers"] == n
                while time.monotonic()-start < runtime:
                    await asyncio.sleep(min(15, runtime))
                    for task in tasks:
                        if task.done():
                            task.result()
                    row = await sample("/journal/api/status")
                    assert row["queue_depth"] <= 1 and row["subscribers"] == n
                    metrics = (await sample("/api/v1/admin/games"))["metrics"]
                    print(json.dumps(dict(seconds=round(time.monotonic()-start),viewers=n,
                          jpeg=row["jpeg_count"]-first["jpeg_count"],min_frames=min(counts),
                          source=row["source_metrics"],fps=row["capture_fps"],drops=row["dropped"],inferences=row["inferences"],
                          **{k:metrics.get(k) for k in ("cpu","used","loop_ms")})),flush=True)
                # A placeholder or a decoder that only drains its probe buffer must fail.
                elapsed = time.monotonic() - start
                assert row["source_metrics"]["seq"]-first["source_metrics"]["seq"] >= 3*elapsed
                assert min(counts)-initial >= 2.5*elapsed
                assert 2.5*elapsed <= row["jpeg_count"]-first["jpeg_count"] <= 6*elapsed
            finally:
                for t in tasks:
                    t.cancel()
                await asyncio.gather(*tasks,return_exceptions=True)
            await asyncio.sleep(1)
            assert (await sample("/journal/api/status"))["subscribers"] == 0


asyncio.run(main())
