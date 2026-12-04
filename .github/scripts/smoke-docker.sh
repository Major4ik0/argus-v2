#!/usr/bin/env bash
set -euo pipefail

image=${1:?Usage: smoke-docker.sh IMAGE}
container=$(docker run --detach --pull never --network none \
  -e APP_ENV=prod \
  -e DB_HOST=127.0.0.1 \
  -e DB_PASSWORD=offline-smoke-test \
  -e VISION_MODE=worker \
  "$image")
cleanup() {
  local status=$?
  if (( status != 0 )); then
    docker logs "$container" >&2 || true
  fi
  docker rm -f "$container" >/dev/null || true
}
trap cleanup EXIT

# This probe runs inside the container because it has no external network.
docker exec -i "$container" python - <<'PY'
import json
import re
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener

base_url = "http://127.0.0.1:8000"
open_url = build_opener(ProxyHandler({})).open
for attempt in range(60):
    try:
        with open_url(f"{base_url}/openapi.json", timeout=2) as response:
            schema = json.load(response)
        break
    except (URLError, TimeoutError):
        if attempt == 59:
            raise
        time.sleep(1)

if "/api/v1/schedule/calendar" not in schema["paths"]:
    raise RuntimeError("The schedule API is missing from OpenAPI.")

for route in ("/", "/display"):
    with open_url(f"{base_url}{route}", timeout=5) as response:
        html = response.read()
        script = re.search(rb'<script[^>]+src="(/assets/[^"]+\.js)"', html)
        if response.headers.get_content_type() != "text/html" or script is None:
            raise RuntimeError(f"No built frontend served at {route}.")

asset_path = script[1].decode("ascii")
with open_url(f"{base_url}{asset_path}", timeout=5) as response:
    if "javascript" not in response.headers.get_content_type() or not response.read(1):
        raise RuntimeError(f"The frontend script is missing at {asset_path}.")

print("Offline startup verified: schedule API schema, frontend, and kiosk frontend.")
PY
