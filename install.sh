#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "$0")"
if (( EUID != 0 )); then echo 'Запустите sudo bash install.sh' >&2; exit 1; fi
for cmd in docker python3 sha256sum tar flock; do command -v "$cmd" >/dev/null || { echo "Не установлен $cmd"; exit 1; }; done
[[ $(uname -m) == x86_64 ]] || { echo "Комплект рассчитан на Linux x86-64"; exit 1; }
exec 9>/run/lock/argus-offline-install.lock
flock -n 9 || { echo 'Установка уже выполняется'; exit 1; }
docker info >/dev/null
sha256sum --strict -c SHA256SUMS
exec python3 - "$@" <<'PY'
import argparse, datetime, json, os, re, secrets, shutil, signal, subprocess, sys, tempfile, time
from pathlib import Path

p = argparse.ArgumentParser(description="АВТОНОМНАЯ УСТАНОВКА АРГУС")
p.add_argument("--name", default="argus-app")
p.add_argument("--network", default="bridge", help="Сеть для первой установки")
p.add_argument("--port", type=int, default=8000, help="Порт для первой установки")
p.add_argument("--reinstall", action="store_true", help="Повторно установить эту версию с резервной копией")
p.add_argument("--check", action="store_true", help="Проверка без замены контейнера")
a = p.parse_args()
name = a.name
if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}", name) or not 1 <= a.port <= 65535:
    p.error("Проверьте имя контейнера и порт")
entries = Path("SHA256SUMS").read_text().splitlines()
archives = [m for line in entries if (m := re.fullmatch(
    r"([a-f0-9]{64})  argus_v([0-9]+(?:[.][0-9]+){3,4})[.]tar[.]gz", line
))]
if len(archives) != 1 or any(not any(re.fullmatch(r"[a-f0-9]{64}  " + re.escape(f), line)
                                    for line in entries) for f in ("install.sh", "argus-pg-backup.tar.gz")):
    p.error("Проверьте SHA256SUMS и файлы релиза")
image_hash, version = archives[0].groups()
archive = f"argus_v{version}.tar.gz"
image = f"argus-v2:v{version}"
asset_hash = "f2b9931b02ba41f9b9421e7d211b06e6d6115d45ba28483c2981ae11fc4fc13c"
new_assets = Path("cs-assets.tar").is_file()
if new_assets:
    subprocess.run(["sha256sum", "--check", "--strict", "-"],
                   input=asset_hash + "  cs-assets.tar\n", text=True, check=True)
helper = "argus-pg-backup:16"
base = Path("/var/lib/argus-offline") / name
base.mkdir(mode=0o700, parents=True, exist_ok=True)
stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(3)
backup = base / ("backup-" + stamp)
assets = base / ("assets-" + stamp)
old_name = name + "-before-" + stamp

def log(msg):
    print(msg, flush=True)

def docker(*args, capture=False, out=None, env=None, timeout=None):
    r = subprocess.run(["docker", *args], stdout=subprocess.PIPE if capture else out,
                       env=env, timeout=timeout)
    if r.returncode:
        raise RuntimeError("Ошибка Docker при выполнении " + args[0])
    if capture:
        return r.stdout.decode().strip()

def inspect(target):
    return json.loads(docker("inspect", "--type", "container", target, capture=True))[0]

def envdict(lines):
    return dict(x.split("=", 1) for x in lines if "=" in x and not x.startswith("#"))

def ready(with_cs):
    probe = """import json, socket, urllib.request as u
op=u.build_opener(u.ProxyHandler({}))
data=json.load(op.open('http://127.0.0.1:8000/api/v1/health',timeout=3))
assert data['database']=='connected' and data['schema']=='ready'
if not WITH_CS:
    raise SystemExit(0)
try:
    op.open('http://127.0.0.1:8779/account',timeout=2)
except u.HTTPError as error:
    assert error.code==403
else:
    raise RuntimeError('CS proxy check failed')
"""
    probe = probe.replace("WITH_CS", str(with_cs))
    for i in range(40):
        result = subprocess.run(["docker","exec",name,"python","-c",probe],
                                stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=12)
        if result.returncode == 0:
            return True
        time.sleep(2)
    return False

def run():
    old = inspect(name) if name in docker("ps","-a","--format","{{.Names}}",capture=True).splitlines() else None
    mounts, opts, env = {}, [], {}
    network = a.network
    restart = "unless-stopped"
    if old:
        h, cfg = old["HostConfig"], old["Config"]
        network = h["NetworkMode"]
        nets = old["NetworkSettings"]["Networks"]
        if network == "default":
            network = "bridge"
        if h["AutoRemove"] or h["Privileged"] or len(nets)!=1 or network not in nets or nets[network].get("IPAMConfig"):
            raise RuntimeError("Нестандартная сеть, привилегированный или временный контейнер. Автозамена отключена.")
        if cfg.get("Entrypoint") or cfg["Cmd"] != ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000"] or cfg.get("User"):
            raise RuntimeError("Обнаружена нестандартная команда запуска или пользователь. Контейнер сохранён.")
        if any(k.startswith("com.docker.compose.") for k in cfg.get("Labels") or {}):
            raise RuntimeError("Контейнер управляется Compose. Примените compose.cs.yaml к его проекту.")
        if h.get("Devices") or h.get("CapAdd") or h.get("Tmpfs") or h.get("SecurityOpt") or h.get("ReadonlyRootfs") or h.get("CapDrop"):
            raise RuntimeError("Нестандартные параметры Docker. Автозамена отключена.")
        env = envdict(cfg["Env"])
        for m in old["Mounts"]:
            dest = m["Destination"]
            if dest == "/cs-assets" and new_assets:
                continue
            if m["Type"] not in ("volume","bind"):
                raise RuntimeError("Неподдерживаемый тип тома")
            src = m["Name"] if m["Type"]=="volume" else m["Source"]
            mounts[dest] = src + ":" + dest + (":rw" if m["RW"] else ":ro")
        for port, bindings in (h["PortBindings"] or {}).items():
            for bind in bindings or []:
                ip = bind["HostIp"]
                if ":" in ip: ip = "["+ip+"]"
                opts.extend(["-p", (ip+":" if ip else "")+bind["HostPort"]+":"+port])
        for key, flag in [("Dns","--dns"),("DnsSearch","--dns-search"),("ExtraHosts","--add-host")]:
            for val in h.get(key) or []: opts.extend([flag,val])
        if h.get("Memory"): opts.extend(["--memory",str(h["Memory"])])
        if h.get("NanoCpus"): opts.extend(["--cpus",str(h["NanoCpus"]/1e9)])
        policy = h["RestartPolicy"]
        restart = policy["Name"] or "no"
        if policy["MaximumRetryCount"]: restart += ":" + str(policy["MaximumRetryCount"])
    else:
        config = Path("argus.env")
        if not config.is_file():
            raise RuntimeError("Нет контейнера "+name+". Для первой установки подготовьте argus.env с подключением к существующей БД АРГУС.")
        env = envdict(config.read_text(encoding="utf-8-sig").splitlines())
        env.setdefault("APP_ENV","prod")
        if network != "host": opts.extend(["-p",str(a.port)+":8000"])
    for key in ["DB_HOST","DB_NAME","DB_USER","DB_PASSWORD"]:
        if not env.get(key): raise RuntimeError("Не задан "+key+". Исходный сервер не изменён.")
    if any(not re.fullmatch("[a-zA-Z_][a-zA-Z0-9_]*",k) for k in env):
        raise RuntimeError("Недопустимое имя переменной окружения")
    docker("network","inspect",network,capture=True)
    if env.get("ARGUS_CS_DATA_DIR") and env["ARGUS_CS_DATA_DIR"]!="/app/backend/data/cs":
        raise RuntimeError("Нестандартное расположение статистики. Проверьте ARGUS_CS_DATA_DIR.")
    if shutil.disk_usage(base).free < 2*1024**3:
        raise RuntimeError("Недостаточно места в /var/lib. Требуется минимум 2 ГиБ плюс место для резервных копий.")
    if old and not old["State"]["Running"] and not a.reinstall:
        raise RuntimeError("Контейнер остановлен. Для явной замены используйте --reinstall.")
    if a.check:
        log("Проверка комплекта и параметров пройдена. Контейнеры не изменены.")
        return
    labels = (old["Config"].get("Labels") or {}) if old else {}
    with_cs = new_assets or "/cs-assets" in mounts
    fingerprint = asset_hash if new_assets else labels.get("argus.assets", "")
    if (old and not a.reinstall and labels.get("argus.archive") == image_hash
            and old["Config"]["Image"] == image and labels.get("argus.assets") == fingerprint
            and old["State"]["Running"] and ready(with_cs)):
        log("Версия уже установлена. Проверка пройдена, перезапуск не нужен.")
        return
    log("Загрузка локальных образов")
    docker("load","-i",archive)
    docker("load","-i","argus-pg-backup.tar.gz")
    if new_assets:
        assets.mkdir(mode=0o755)
        subprocess.run(["tar","--no-same-owner","-xf","cs-assets.tar","-C",str(assets)],check=True)
        for f in ["public/game.dat","public/files.json","vendor/xash/dist/xash.wasm","vendor/cs/dlls/cs_emscripten_wasm32.wasm"]:
            if not (assets/f).is_file(): raise RuntimeError("Нет файла "+f)
        mounts["/cs-assets"] = str(assets)+":/cs-assets:ro"
    if with_cs:
        log("Проверка ресурсов и карт")
        docker("run","--rm","--pull","never","--network","none","-v",mounts["/cs-assets"],
               "-w","/app/cs","--entrypoint","bun",image,"test")
    backup.mkdir(mode=0o700)
    log("Резервная копия PostgreSQL и данных в "+str(backup))
    db = dict(os.environ, PGPASSWORD=env["DB_PASSWORD"], PGCONNECT_TIMEOUT="10")
    def dump():
        with (backup/"postgres.dump").open("xb") as out:
            docker("run","--rm","--pull","never","--network",network,"-e","PGPASSWORD","-e","PGCONNECT_TIMEOUT",
                   *dns,helper,"pg_dump","-Fc","-h",env["DB_HOST"],"-p",env.get("DB_PORT","5432"),
                   "-U",env["DB_USER"],"-d",env["DB_NAME"],out=out,env=db)
    dns = []
    for i in range(0,len(opts),2):
        if opts[i] in ("--dns","--dns-search","--add-host"): dns.extend(opts[i:i+2])
    old_stopped = renamed = False
    created = None
    try:
        if old:
            (backup/"container.json").write_text(json.dumps(old))
            if old["State"]["Running"]:
                docker("stop","-t","45",old["Id"])
                old_stopped = True
        dump()
        for folder in ["/app/backend/data","/app/backend/app/data","/app/backend/uploads"]:
            target = backup / folder.strip("/").replace("/","-")
            if old:
                exists = subprocess.run(["docker","cp","-a",old["Id"]+":"+folder+"/.",str(target)]).returncode == 0
                if not exists:
                    raise RuntimeError("Ошибка копирования "+folder)
            if folder not in mounts and not any(folder.startswith(m+"/") for m in mounts):
                new = base / (folder.strip("/").replace("/","-")+"-"+stamp)
                if old: shutil.copytree(target,new,symlinks=True)
                else: new.mkdir()
                mounts[folder] = str(new)+":"+folder+":rw"
        if old:
            docker("rename",old["Id"],old_name)
            renamed = True
        log("Запуск "+name)
        with tempfile.NamedTemporaryFile(mode="w",dir=base) as f:
            for k,v in env.items():
                if "\n" in v or "\r" in v: raise RuntimeError("Многострочная переменная "+k)
                f.write(k+"="+v+"\n")
            f.flush()
            created = docker("create","--pull","never","--name",name,"--restart",restart,"--network",network,
                             "--label","argus.installer="+version,"--label","argus.archive="+image_hash,"--label","argus.assets="+fingerprint,"--env-file",f.name,*opts,
                             *[x for mount in mounts.values() for x in ("-v",mount)],
                             image,capture=True)
        docker("start",created)
        if not ready(with_cs): raise RuntimeError("Сервисы не прошли проверку готовности")
        log("Готово. АРГУС и PostgreSQL отвечают." + (" Игровой сервер доступен." if with_cs else ""))
        if renamed: docker("update","--restart=no",old_name,capture=True)
        if renamed: log("Предыдущий контейнер остановлен и сохранён как "+old_name)
        log("Порты контейнера")
        docker("port",name)
    except BaseException:
        if created:
            docker("rm","-f",created)
        if renamed:
            docker("rename",old["Id"],name)
            docker("update","--restart="+restart,name,capture=True)
        if old_stopped: docker("start",old["Id"])
        log("Ошибка установки. Автоматическая перезапись базы не выполнялась. Проверьте копии в "+str(backup))
        raise

signal.signal(signal.SIGTERM,lambda *_: sys.exit(143))
try:
    run()
except Exception as error:
    sys.exit("Установка остановлена. "+str(error))
PY
