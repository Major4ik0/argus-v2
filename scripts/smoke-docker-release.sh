#!/usr/bin/env bash
# Run only against disposable containers on a network with no external route.
set -Eeuo pipefail

image=${1:?Usage: smoke-docker-release.sh IMAGE}
pg_image=${ARGUS_SMOKE_PG_IMAGE:-postgres:16-alpine}
rtsp_image=${ARGUS_SMOKE_RTSP_IMAGE:-bluenviron/mediamtx:1-ffmpeg}
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
for dependency in "$image" "$pg_image" "$rtsp_image"; do
  docker image inspect "$dependency" >/dev/null
done

scratch=$(mktemp -d)
prefix="argus-smoke-$(basename "$scratch" | tr '[:upper:]' '[:lower:]' | tr . -)"
network="$prefix-net"
db="$prefix-db"
camera="$prefix-rtsp"
sender="$prefix-sender"
app="$prefix-app"
cleanup() {
  result=$?
  if ((result)); then
    docker logs "$app" 2>&1 | grep -E 'Exception in thread|Error:|Видеопоток активен|Потерян сигнал' | tail -15 || true
    for container in "$app" "$db" "$camera" "$sender"; do
      docker logs --tail 100 "$container" 2>&1 || true
    done
  fi
  docker exec "$app" chown -R "$(id -u):$(id -g)" /app/backend/data /app/backend/uploads >/dev/null 2>&1 || true
  docker rm -fv "$app-load" "$app" "$sender" "$camera" "$db" >/dev/null 2>&1 || true
  docker image rm "$prefix-update" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
  rm -rf "$scratch" || true
}
trap cleanup EXIT

mkdir "$scratch"/{data,uploads,models}
printf 'smoke-model-mount\n' > "$scratch/models/sentinel"
docker network create --internal "$network" >/dev/null
docker run --pull never -d --name "$db" --network "$network" --network-alias argus-db \
  -e POSTGRES_PASSWORD=release-smoke-password -e POSTGRES_DB=argus_smoke "$pg_image" >/dev/null
for attempt in {1..40}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres -d argus_smoke >/dev/null; then break; fi
  sleep 1
done
sql() {
  docker exec -i "$db" psql -v ON_ERROR_STOP=1 -U postgres -d argus_smoke "$@"
}
# Run the backend suite against isolated databases before starting the release app.
docker run --pull never --rm --name "$prefix-tests" --network "$network" --workdir /app \
  --mount "type=bind,src=$script_dir/../backend/tests,dst=/app/backend/tests,readonly" \
  -e "ARGUS_TEST_DATABASE_URL=postgresql://postgres:release-smoke-password@argus-db:5432/argus_smoke" \
  --entrypoint python "$image" -m unittest discover -s backend/tests -v

# The production timetable is preexisting. Only the relations needed at startup
# are provided here, with synthetic fixtures and no production data.
sql <<'SQL'
CREATE TABLE public.people (mid integer PRIMARY KEY, lastname text, firstname text, patronymic text);
CREATE TABLE public.studyyears (school_year integer PRIMARY KEY, name text, number integer);
CREATE TABLE public.nnz_schedule_variants (sh_var_id integer PRIMARY KEY, sh_var_name text, s_year_id integer);
CREATE TABLE public.kiosk_settings (key varchar(50) PRIMARY KEY, value text NOT NULL);
INSERT INTO public.kiosk_settings VALUES ('camera_source', 'rtsp://argus-rtsp:8554/smoke');
SQL

docker run --pull never -d --name "$camera" --network "$network" --network-alias argus-rtsp "$rtsp_image" >/dev/null
docker run --pull never -d --name "$sender" --network "$network" --entrypoint /bin/sh "$rtsp_image" -ec '
  while :; do
    ffmpeg -hide_banner -loglevel error -re -f lavfi -i color=size=320x240:rate=5 \
      -c:v libx264 -threads 1 -preset ultrafast -tune zerolatency -pix_fmt yuv420p -g 5 -keyint_min 5 -sc_threshold 0 \
      -f rtsp -rtsp_transport tcp rtsp://argus-rtsp:8554/smoke || sleep 1
  done
' >/dev/null

launch_app() {
  docker run --pull never -d --name "$app" --network "$network" \
    --log-driver json-file --log-opt max-size=20m --log-opt max-file=3 \
    --cpus "${smoke_cpu:-1.5}" --memory "${smoke_memory:-3g}" \
    -e 'ARGUS_MONITOR_DISKS={"data":{"name":"Fixture data","mount":"/test/data"},"duplicate":{"name":"Fixture duplicate","mount":"/test/repeat"},"second":{"name":"Fixture second","mount":"/test/second"},"missing":{"name":"Fixture missing","mount":"/test/missing"}}' \
    --mount "type=bind,src=$scratch/data,dst=/run/argus-disks/data,readonly" \
    --mount "type=bind,src=$scratch/data,dst=/run/argus-disks/duplicate,readonly" \
    --mount 'type=tmpfs,destination=/run/argus-disks/second,tmpfs-size=16777216' \
    -e APP_ENV=prod -e VISION_MODE=embedded -e ARGUS_TIMEZONE=Europe/Moscow -e TZ=Europe/Moscow \
    -e DB_HOST=argus-db -e DB_PORT=5432 -e DB_NAME=argus_smoke -e DB_USER=postgres \
    -e DB_PASSWORD=release-smoke-password -e AD_SERVER=127.0.0.1 \
    --mount "type=bind,src=$scratch/data,dst=/app/backend/data" \
    --mount "type=bind,src=$scratch/uploads,dst=/app/backend/uploads" \
    --mount "type=bind,src=$scratch/models,dst=/app/models,readonly" "$image" >/dev/null
}

wait_for_app() {
  local started_at
  started_at=$(docker inspect --format '{{.State.StartedAt}}' "$app")
  docker exec -i "$app" python - "$started_at" <<'PY'
import json
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from urllib.request import build_opener, ProxyHandler

opener = build_opener(ProxyHandler({}))
def request(path):
    return opener.open("http://127.0.0.1:8000" + path, timeout=3).read()

deadline = time.monotonic() + 60
while time.monotonic() < deadline:
    try:
        health = json.loads(request("/api/v1/health"))
        if health.get("database") == "connected" and health.get("schema") == "ready":
            ready = time.time()
            break
    except OSError:
        pass
    time.sleep(.1)
else:
    raise RuntimeError("ARGUS did not reach readiness")

assert health["database"] == "connected", health
assert health["schema"] == "ready", health
clock = json.loads(request("/api/v1/time"))
utc, local = map(datetime.fromisoformat, (clock["utc"], clock["local"]))
assert clock["timezone"] == "Europe/Moscow" and utc == local
assert local.utcoffset() == timedelta(hours=3)
assert time.strftime("%z") == "+0300"
assert b"/assets/" in request("/")
assert json.loads(request("/kafedra/api/auth/mode"))["argus"] is True
assert request("/journal/login")
assert not Path("/dev/video0").exists()
assert Path("/app/models/sentinel").read_text().strip() == "smoke-model-mount"
print(round((ready - datetime.fromisoformat(sys.argv[1]).timestamp()) * 1000))
PY
}

start_app() {
  launch_app
  wait_for_app
}

if [[ -n ${ARGUS_PREVIOUS_IMAGE:-} ]]; then
  candidate=$image
  previous=$ARGUS_PREVIOUS_IMAGE
  test "$candidate" != "$previous"
  image=$previous
  start_app
  sql -c "INSERT INTO public.argus_users (username,role,tavern_access) VALUES ('upgrade-fixture','user',true)"
  player=$(sql -Atc "SELECT id FROM public.argus_users WHERE username='upgrade-fixture'")
  docker exec -i "$app" python - <<'PY'
import sqlite3
from pathlib import Path
assert Path("/app/VERSION").read_text().strip() == "2.2.6.9.7"
data = Path("/app/backend/data")
with sqlite3.connect(data/"journal/attendance.db") as db:
    db.execute("INSERT INTO attendance(student_name,date,time,status,reason) VALUES ('Fixture','2026-01-03','09:00:00','absent','manual')")
folder = data/"game-manager"
folder.mkdir(exist_ok=True)
(folder/"settings.json").write_text('{"version":1,"revision":17}')
PY
  upgraded=0
  for image in "$candidate" "$previous" "$candidate"; do
    docker stop "$app" >/dev/null
    docker rm "$app" >/dev/null
    start_app
    test "$player" = "$(sql -Atc "SELECT id FROM public.argus_users WHERE username='upgrade-fixture'")"
    docker exec -i "$app" python - "$player" <<'PY'
from pathlib import Path
import sqlite3
import sys
from app import game_manager
assert game_manager.settings.revision == 17
with sqlite3.connect("/app/backend/data/journal/attendance.db") as db:
    assert db.execute("SELECT status,reason,time FROM attendance WHERE student_name='Fixture'").fetchall()==[("absent","manual","09:00:00")]
if Path("/app/VERSION").read_text().strip() != "2.2.6.9.6":
    from app import game_profiles
    uid = int(sys.argv[1])
    if not game_profiles.identity(uid):
        game_profiles.change(uid,uid,"choose",0,"Fixture")
        game_profiles.change(uid,uid,"request",1,reason="Trial")
    profile = game_profiles.get(uid,True)
    assert profile["nick"]=="Fixture" and profile["request"]["status"]=="pending"
    assert len(profile["audit"])==2 and profile["changes"]==0
PY
    if [[ $image == "$candidate" ]]; then
      docker exec -i "$app" python - "$upgraded" "$player" <<'PYCODE'
import sys
from app.cell_arena import skins
uid=int(sys.argv[2])
with skins.connection(True) as db:
    if sys.argv[1]=="0":
        assert len(skins.listing(db))==5
        texture,thumb=db.execute("SELECT texture,thumb FROM images LIMIT 1").fetchone()
        skins.put(db,"fixture","Fixture",texture,thumb)
        skins.choose(db,uid,"fixture")
        skins.delete(db,"starter-space")
    else:
        assert skins.selected(db,uid)["id"]=="fixture"
        assert {s["id"] for s in skins.listing(db)}=={"fixture","starter-lava","starter-ice","starter-carbon","starter-earth"}
PYCODE
      upgraded=1
    fi
  done
  echo 'Upgrade, rollback and second upgrade preserved account, settings, profile and attendance.'
  exit 0
fi

if [[ ${ARGUS_SMOKE_CHECK_RECOVERY:-0} == 1 ]]; then
  sql -c 'ALTER TABLE public.studyyears RENAME TO studyyears_waiting'
  launch_app
  docker exec -i "$app" python - <<'PY'
import json
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

def assert_unavailable(path):
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        try:
            with urlopen("http://127.0.0.1:8000" + path, timeout=2) as response:
                raise AssertionError(f"Unexpected readiness for {path}: {response.status}")
        except HTTPError as exc:
            assert exc.code == 503, exc.code
            return json.load(exc)
        except URLError:
            time.sleep(.2)
    raise AssertionError(f"Readiness endpoint unreachable: {path}")

assert assert_unavailable("/api/v1/health")["schema"] == "not_ready"
assert assert_unavailable("/")["detail"] == "Сетевые правила недоступны"
PY
  test -z "$(sql -Atc "SELECT to_regclass('public.argus_session_history')")"
  docker logs "$app" >"$scratch/recovery.log" 2>&1
  grep -F 'Запуск камеры отложен' "$scratch/recovery.log" >/dev/null
  if grep -E 'Camera index out of range|can.t open camera by index' "$scratch/recovery.log"; then
    exit 1
  fi
  sql -c 'ALTER TABLE public.studyyears_waiting RENAME TO studyyears'
  startup_ms=$(wait_for_app)
else
  startup_ms=$(start_app)
fi
if [[ -n ${ARGUS_SMOKE_METRICS_FILE:-} ]]; then
  python3 "$script_dir/measure-docker-smoke.py" "$app" "$image" "$network" "$startup_ms" "$ARGUS_SMOKE_METRICS_FILE" "$pg_image" "$rtsp_image"
fi
digest() {
  printf '%s' "$1" | sha256sum | cut -d ' ' -f 1
}
sql -v root_hash="$(digest smoke-root-token)" -v admin_hash="$(digest smoke-admin-token)" \
  -v live_a_hash="$(digest smoke-live-a)" -v live_b_hash="$(digest smoke-live-b)" <<'SQL'
INSERT INTO public.argus_users (username, role, custom_permissions)
VALUES ('smoke-root', 'root', '{}'),
       ('smoke-admin', 'admin', '{"tab_logs":true,"tab_audit":true,"tab_security":true,"tab_monitoring":true,"tab_camera":true}'),
       ('smoke-subject', 'user', '{}'),
       ('smoke-live', 'admin', '{}');
INSERT INTO public.argus_sessions (token_hash, username, expires_at)
VALUES
 (:'root_hash', 'smoke-root', now() + interval '10 minutes'),
 (:'admin_hash', 'smoke-admin', now() + interval '10 minutes'),
 (:'live_a_hash', 'smoke-live', now() + interval '10 minutes'),
 (:'live_b_hash', 'smoke-live', now() + interval '10 minutes');
SQL
docker exec -i "$app" python - <<'PY'
import asyncio
import json
import subprocess
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import build_opener, ProxyHandler, Request

from websockets import connect
from websockets.exceptions import InvalidStatus

opener = build_opener(ProxyHandler({}))
def call(path, token, body=None, method=None):
    target = path if path.startswith("/") else "/api/v1/admin/" + path
    req = Request("http://127.0.0.1:8000" + target,
                  data=json.dumps(body).encode() if body is not None else None, method=method,
                  headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    try:
        with opener.open(req, timeout=8) as response:
            return response.status, json.loads(response.read())
    except HTTPError as exc:
        return exc.code, None

for _ in range(30):
    status, health = call("health-status", "smoke-root-token")
    if status == 200 and health["camera_rtsp"]["camera_connected"]:
        break
    time.sleep(2)
else:
    raise RuntimeError(f"Embedded camera did not connect to the RTSP fixture: {status}, {health}")
assert health["camera_rtsp"]["mode"] == "embedded"
assert health["camera_rtsp"]["is_rtsp"]
assert call("resource-status", "invalid-token")[0] == 401
assert call("resource-status", "smoke-admin-token")[0] == 200
status, resources = call("resource-status", "smoke-root-token")
assert status == 200 and resources["status"] == "fresh", resources
sample = resources["sample"]
assert sample["container"]["cpu_quota"] == {"status": "limited", "value": 1.5}, sample["container"]
assert sample["container"]["memory_limit"] == {"status": "limited", "value": 3 * 1024**3}, sample["container"]
disks = {disk["id"]: disk for disk in sample["disks"]}
assert set(disks) == {"data", "second", "missing"}, disks
assert disks["second"]["filesystem"] == "tmpfs" and disks["second"]["total_bytes"] == 16 * 1024**2
assert disks["missing"]["status"] == "unavailable"
assert call("logs", "smoke-admin-token")[0] == 200
assert call("users", "smoke-admin-token")[0] == 200
status, directory = call("users/page?q=smoke-admin&limit=10&sort=name", "smoke-admin-token")
assert status == 200 and directory["total"] == 1 and directory["limit"] == 10, directory
assert directory["items"][0]["username"] == "smoke-admin" and "permissions" not in directory["items"][0]
assert call("users/detail?username=smoke-admin", "smoke-admin-token")[1]["permissions"]["tab_security"]
assert call("/api/v1/sync/config", "smoke-admin-token")[0] == 403
assert call("/api/v1/sync/test-connection", "smoke-admin-token",
            {"host": "argus-db", "user": "postgres", "db_name": "argus_smoke"}, "POST")[0] == 403
assert call("users/smoke-subject", "smoke-admin-token", {"role": "root"}, "PUT")[0] == 403
assert call("users/smoke-admin/permissions", "smoke-admin-token",
            {"permission_patch": {"tab_monitoring": False}}, "PUT")[0] == 403
assert call("access-control/roles/root", "smoke-root-token", None, "DELETE")[0] == 403

selection = {"usernames": ["smoke-subject"], "operation": "permissions", "permissions": {"tab_monitoring": True}}
status, plan = call("access-control/bulk/preview", "smoke-root-token", selection, "POST")
assert status == 200 and plan["count"] == 1
status, applied = call("access-control/bulk/apply", "smoke-root-token",
                       {**selection, "revision": plan["revision"]}, "POST")
assert status == 200 and applied["updated"] == 1

code_output = subprocess.check_output(
    ["python", "-m", "app.cli", "get-root-code", "--actor", "smoke-root", "--user", "smoke-subject"],
    text=True,
)
approval = next(line for line in code_output.splitlines() if line.startswith("ARGUS-"))
assert call("users/smoke-subject", "smoke-root-token", {"role": "root", "root_code": approval}, "PUT")[0] == 200
assert call("users/smoke-subject", "smoke-root-token", {"role": "user", "root_code": approval}, "PUT")[0] == 403

async def check_revocation():
    camera_url = "ws://127.0.0.1:8000/api/v1/kiosk/admin/ws"
    origin = "http://127.0.0.1:8000"
    headers = {"Cookie": "argus_session=smoke-admin-token"}
    async with (
        connect("ws://127.0.0.1:8000/api/v1/admin/ws/logs?token=smoke-admin-token") as logs,
        connect(camera_url, origin=origin, additional_headers=headers) as camera,
    ):
        assert json.loads(await asyncio.wait_for(camera.recv(), 3))["event"] == "CONNECTED"
        await camera.send("ping")
        async with asyncio.timeout(3):
            while await camera.recv() != "pong":
                pass
        status, _ = await asyncio.to_thread(
            call, "users/smoke-admin/permissions", "smoke-root-token",
            {"permission_patch": {
                "tab_logs": False, "tab_audit": False, "tab_security": False,
                "tab_monitoring": False, "tab_camera": False,
            }}, "PUT",
        )
        assert status == 200
        for endpoint in ("logs", "audit", "users", "users/page", "users/detail?username=smoke-admin", "resource-status", "health-status"):
            assert (await asyncio.to_thread(call, endpoint, "smoke-admin-token"))[0] == 403, endpoint
        for socket in (logs, camera):
            await asyncio.wait_for(socket.wait_closed(), timeout=12)
            assert socket.close_code == 1008
    try:
        async with connect(camera_url, origin=origin, additional_headers=headers):
            raise AssertionError("Camera WebSocket accepted a session without camera permission")
    except InvalidStatus as exc:
        assert exc.response.status_code == 403

async def check_live():
    origin = "http://127.0.0.1:8000"
    url = "ws://127.0.0.1:8000/api/v1/admin/ws/access"
    def cookie(value):
        return {"Cookie": "argus_session=" + value}

    async with connect(url, origin=origin, additional_headers=cookie("smoke-live-a")) as first, \
               connect(url, origin=origin, additional_headers=cookie("smoke-live-b")) as second:
        for socket in (first, second):
            assert json.loads(await asyncio.wait_for(socket.recv(), 3)) == {"type": "access"}
        status, _ = await asyncio.to_thread(call, "users/smoke-live/permissions", "smoke-root-token",
                                            {"permission_patch": {"tab_monitoring": False}}, "PUT")
        assert status == 200
        for socket in (first, second):
            assert json.loads(await asyncio.wait_for(socket.recv(), 3)) == {"type": "access"}
        status, _ = await asyncio.to_thread(call, "users/smoke-live", "smoke-root-token", {"is_active": False}, "PUT")
        assert status == 200
        for socket in (first, second):
            assert json.loads(await asyncio.wait_for(socket.recv(), 3)) == {"type": "access"}
            await asyncio.wait_for(socket.wait_closed(), timeout=3)
            assert socket.close_code == 1008
    status, page = await asyncio.to_thread(call, "sessions?size=10&search=smoke-root", "smoke-root-token")
    assert status == 200 and page["total"] == 1
    assert page["items"][0]["own"] and page["items"][0]["state"] == "offline"
    assert (await asyncio.to_thread(call, "sessions", "smoke-admin-token"))[0] == 403
    assert (await asyncio.to_thread(call, "users/smoke-live", "smoke-root-token", {"is_active": True}, "PUT"))[0] == 200
    for token in ("smoke-live-a", "smoke-live-b"):
        assert not call("me/permissions", token)[1]["authenticated"]

asyncio.run(check_live())
asyncio.run(check_revocation())
policy = {"target": "127.0.0.1", "scope": "journal", "reason": "Проверка изолированного образа"}
status, preview = call("network/rules/preview", "smoke-root-token", policy, "POST")
assert status == 200 and not preview["self_block"], preview
status, applied = call("network/rules/apply", "smoke-root-token", {**policy, "revision": preview["revision"]}, "POST")
assert status == 200 and applied["revoked"] == 0, applied
assert call("/journal/login", "smoke-root-token")[0] == 403
assert opener.open("http://127.0.0.1:8000/display", timeout=5).status == 200
subprocess.run(
    ["python", "-m", "app.cli", "unblock-network", "--rule", str(applied["id"]), "--reason", "Проверка CLI"],
    check=True,
)
for _ in range(25):
    try:
        if opener.open("http://127.0.0.1:8000/journal/login", timeout=3).status == 200:
            break
    except HTTPError:
        time.sleep(.25)
else:
    raise RuntimeError("Network recovery was not applied")

policy["target"] = "192.0.2.90"
status, preview = call("network/rules/preview", "smoke-root-token", policy, "POST")
assert status == 200
status, applied = call("network/rules/apply", "smoke-root-token", {**policy, "revision": preview["revision"]}, "POST")
assert status == 200 and applied["revoked"] == 0
Path("/app/backend/data/smoke-sentinel").write_text("persistent-data")
Path("/app/backend/uploads/smoke-sentinel").write_text("persistent-uploads")
PY

first_id=$(docker inspect --format '{{.Id}}' "$app")
docker stop "$app" >/dev/null
docker rm "$app" >/dev/null
start_app
test "$(docker inspect --format '{{.Id}}' "$app")" != "$first_id"
docker exec "$app" python -c '
from pathlib import Path
assert Path("/app/backend/data/smoke-sentinel").read_text() == "persistent-data"
assert Path("/app/backend/uploads/smoke-sentinel").read_text() == "persistent-uploads"
import json
from urllib.request import ProxyHandler, Request, build_opener
opener = build_opener(ProxyHandler({}))
def request(path):
    return json.load(opener.open(Request("http://127.0.0.1:8000/api/v1/admin/" + path,
                     headers={"Authorization": "Bearer smoke-root-token"}), timeout=5))
page = request("sessions?search=smoke-root")
assert page["total"] == 1 and page["items"][0]["own"]
assert page["totals"]["online_tabs"] == 0
assert request("sessions?state=ended&search=smoke-live")["total"] == 2
assert request("network/tables/rules?status=enabled&search=192.0.2.90")["total"] == 1
assert request("network/tables/history")["total"] >= 3

'
test "$(sql -Atc "SELECT custom_permissions->>'tab_security' FROM public.argus_users WHERE username='smoke-admin'")" = false
test "$(sql -Atc "SELECT value FROM public.kiosk_settings WHERE key='camera_source'")" = rtsp://argus-rtsp:8554/smoke
printf '%s\n' 'Embedded RTSP, external PostgreSQL, Moscow time, permission revocation and container replacement passed.'

# Separate experiment, after all standard release measurements.
if [[ -n ${ARGUS_GAME_REPORT:-} ]]; then
  sql <<'SQL'
UPDATE public.argus_sessions SET expires_at=now()+interval '20 minutes' WHERE username='smoke-root';
ALTER TABLE public.nnz_schedule_variants ADD COLUMN IF NOT EXISTS sh_var_comments text;
CREATE TABLE IF NOT EXISTS public.nnz_schedule (sh_var_id int);
INSERT INTO public.nnz_schedule_variants (sh_var_id,sh_var_name) VALUES (888,'Fixture');
INSERT INTO public.nnz_schedule (sh_var_id) SELECT 888 FROM generate_series(1,100);
SQL
  for i in {0..29}; do
    printf "INSERT INTO public.argus_users (username,role,tavern_access) VALUES ('pressure-%d','user',true);\n" "$i"
    printf "INSERT INTO public.argus_sessions (username,token_hash,expires_at) VALUES ('pressure-%d','%s',now()+interval '20 minutes');\n" "$i" "$(digest "pressure-$i")"
  done | sql >/dev/null
  # Use the synthetic stream only, after release measurements.
  docker exec "$app" python -c '
from pathlib import Path
import json
path = Path("/app/backend/data/journal/config.json")
config = json.loads(path.read_text()) if path.exists() else {}
config["video_source"] = "rtsp://argus-rtsp:8554/smoke"
path.write_text(json.dumps(config))'
  smoke_cpu=2
  for gib in 2 4; do
    docker stop "$app" >/dev/null
    docker rm "$app" >/dev/null
    if [[ $gib == 4 ]]; then
      # New image ID with the same tested binaries and unchanged data mounts.
      printf 'FROM %s\nLABEL argus.fixture=update\n' "$image" |
        docker buildx build --builder default --pull=false --load -t "$prefix-update" -
      test "$(docker image inspect -f '{{.Id}}' "$image")" != "$(docker image inspect -f '{{.Id}}' "$prefix-update")"
      image="$prefix-update"
    fi
    smoke_memory="${gib}g"
    start_app
    docker run --pull never --rm --name "$app-load" --network "$network" --entrypoint python -i \
      -e DB_HOST=argus-db -e ARGUS_GAME_SCALE "$image" - "$app" "$gib" <"$script_dir/game-pressure.py" | tee -a "$ARGUS_GAME_REPORT"
    test "$(docker inspect --format '{{.State.OOMKilled}}' "$app")" = false
    docker exec "$app" sh -ec 'if test -f /sys/fs/cgroup/memory.events; then
      cat /sys/fs/cgroup/memory.events
      grep -qx "oom_kill 0" /sys/fs/cgroup/memory.events
    fi' | tee -a "$ARGUS_GAME_REPORT"
  done
  # Stop only the synthetic publisher. Require actual frame sequence recovery.
  docker stop -t 2 "$sender" >/dev/null
  docker exec -i "$app" python - <<'PY'
import json,time,urllib.request
req=urllib.request.Request("http://127.0.0.1:8000/journal/api/status",
                           headers={"Cookie":"argus_session=smoke-root-token"})
for _ in range(35):
    with urllib.request.urlopen(req,timeout=4) as response:
        source=json.load(response)["source_metrics"]
    if not source["connected"]:
        break
    time.sleep(1)
else:
    raise RuntimeError("Signal loss not detected")
PY
  docker start "$sender" >/dev/null
  docker exec -i "$app" python - <<'PY'
import json,time,urllib.request
req=urllib.request.Request("http://127.0.0.1:8000/journal/api/status",
                           headers={"Cookie":"argus_session=smoke-root-token"})
last = None
for _ in range(60):
    with urllib.request.urlopen(req,timeout=4) as response:
        source=json.load(response)["source_metrics"]
    if source["connected"] and source["age_ms"] is not None and source["age_ms"] < 2000:
        if last is not None and source["seq"] > last:
            print("RTSP restored",source)
            break
        last=source["seq"]
    time.sleep(1)
else:
    raise RuntimeError("Stream not restored")
PY
  seconds=20
  if [[ ${ARGUS_VISION_HOUR:-0} == 1 ]] || {
    [[ ${GITHUB_EVENT_NAME:-} == pull_request ]] && git log -1 --format=%s HEAD^2 | grep -Fq '[vision-soak]'
  }; then
    seconds=3610
  fi
  sql -c "UPDATE public.argus_sessions SET expires_at=now()+interval '90 minutes' WHERE username='smoke-root'"
  docker run --pull never --rm --name "$app-load" --network "$network" --entrypoint python -i \
    "$image" - "$app" "$seconds" <"$script_dir/vision-soak.py" | tee -a "$ARGUS_GAME_REPORT"
  if [[ ${ARGUS_ARENA_SECONDS:-0} -gt 0 ]]; then
    sql -c "UPDATE public.argus_sessions SET expires_at=now()+interval '90 minutes' WHERE username='smoke-root' OR username LIKE 'pressure-%'"
    docker run --pull never --rm --name "$app-load" --network "$network" --entrypoint python -i \
      -e DB_HOST=argus-db "$image" - "$app" "$ARGUS_ARENA_SECONDS" <"$script_dir/cell-arena/portal_load.py" | tee -a "$ARGUS_GAME_REPORT"
  fi
  test "$(docker inspect --format '{{.State.OOMKilled}}' "$app")" = false
fi
