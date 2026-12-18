"""Single-worker game control. Only supervisors hold internal credentials."""

import asyncio
import atexit
import json
import logging
import os
import tempfile
import time
from collections import deque
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Annotated, Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator

from .api.v1.game_restrictions import same_origin
from .core.security import require_root
from .core.database import get_db_connection
from . import profile_api, game_profiles, game_ratings
from .core.time_format import ARGUS_TIMEZONE, local_now

directory = Path(__file__).resolve().parents[1] / "data/game-manager"


def active_root(user=Depends(require_root)):
    if user.role != "root" or not user.is_active:
        raise HTTPException(403)
    return user


router = APIRouter(
    prefix="/api/v1/admin/games",
    dependencies=[Depends(active_root)],
    include_in_schema=False,
)
games = ("cs", "tavern")
Game = Literal["cs", "tavern"]
clock = r"^([01]\d|2[0-3]):[0-5]\d$"


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Window(Model):
    day: int = Field(ge=0, le=6)
    start: str = Field(pattern=clock)
    end: str = Field(pattern=clock)

    def contains(self, now):
        minute = now.strftime("%H:%M")
        today = now.weekday() == self.day
        if self.start < self.end:
            return today and self.start <= minute < self.end
        return (today and minute >= self.start) or (
            (now.weekday() - 1) % 7 == self.day and minute < self.end
        )


class Policy(Model):
    enabled: bool = True
    auto: bool = True
    recover: bool = True
    visible: bool = True
    create: bool = True
    join: bool = True
    rooms: int = Field(default=5, ge=1, le=100)
    seats: int = Field(default=8, ge=1, le=8)
    players: int = Field(default=800, ge=1, le=800)
    idle: int = Field(default=21600, ge=60, le=86400)
    cleanup: bool = True
    empty: int = Field(default=21600, ge=60, le=86400)
    scheduled: bool = False
    force: bool = False
    windows: list[Window] = Field(default_factory=list, max_length=100)

    def available(self):
        return not self.scheduled or any(w.contains(local_now()) for w in self.windows)


class CS(Policy):
    rooms: int = Field(default=3, ge=1, le=30)
    seats: int = Field(default=4, ge=1, le=8)
    players: int = Field(default=240, ge=1, le=240)
    bots: int = Field(default=0, ge=0, le=2)
    private: bool = True
    empty: int = Field(default=180, ge=60, le=86400)
    idle: int = Field(default=900, ge=60, le=86400)


class Arena(Policy):
    rooms: int = Field(default=4, ge=1, le=8)
    seats: int = Field(default=20, ge=1, le=20)
    players: int = Field(default=20, ge=1, le=64)
    bots: int = Field(default=3, ge=0, le=8)
    idle: int = Field(default=30, ge=5, le=600)


class Tavern(Policy):
    matches: int = Field(default=5, ge=1, le=100)


class Guard(Model):
    enabled: bool = True
    cpu: list[int] = [70, 75, 85]
    ram: list[int] = [70, 80, 85, 90]
    interval: int = Field(default=10, ge=2, le=300)
    duration: int = Field(default=30, ge=1, le=3600)
    stable: int = Field(default=60, ge=1, le=3600)
    first: Game = "cs"
    mode: Literal["warn", "start", "join", "drain"] = "start"

    @model_validator(mode="after")
    def thresholds(self):
        for values, size in ((self.cpu, 3), (self.ram, 4)):
            if (
                len(values) != size
                or values != sorted(set(values))
                or not 0 < values[0] < values[-1] <= 100
            ):
                raise ValueError("thresholds")
        return self


critical = ["Сбой", "Ошибка запуска", "Пауза", "Критическая нагрузка", "Ошибка записи"]
categories = critical + [
    "Запуск",
    "Остановка",
    "Включение",
    "Отключение",
    "Создание комнаты",
    "Закрытие комнаты",
    "Начало матча",
    "Завершение матча",
    "Подключение",
    "Отключение игрока",
    "Лимит комнат",
    "Лимит игроков",
    "Зависание",
    "Перезапуск",
    "Задержка",
    "CPU",
    "RAM",
    "Защита",
    "Готовность",
    "Снятие ограничений",
]


class Alerts(Model):
    enabled: bool = True
    arena: bool = True
    cs: bool = True
    tavern: bool = True
    only: bool = False
    repeat: int = Field(default=300, ge=1, le=86400)
    start: str = Field(default="00:00", pattern=clock)
    end: str = Field(default="00:00", pattern=clock)
    arenaEvents: list[str] = Field(default=critical, max_length=len(categories))
    csEvents: list[str] = Field(default=critical, max_length=len(categories))
    tavernEvents: list[str] = Field(default=critical, max_length=len(categories))

    @model_validator(mode="after")
    def known(self):
        if set(self.csEvents + self.tavernEvents + self.arenaEvents) - set(categories):
            raise ValueError("events")
        return self


class Settings(Model):
    version: Literal[1] = 1
    revision: int = Field(default=0, ge=0)
    arena: Arena = Arena()
    cs: CS = CS()
    tavern: Tavern = Tavern()
    guard: Guard = Guard()
    alerts: Alerts = Alerts()


read_errors = []


def load():
    for name in ("settings.json", "backup.json"):
        try:
            common=json.loads((directory / name).read_bytes())
            # Older versions reject unknown policy fields. Keep their file format.
            extra=directory / ("arena-" + name)
            if extra.exists():
                extension=json.loads(extra.read_bytes())
                common["arena"]=extension["arena"]
                common.setdefault("alerts",{}).update(extension["alerts"])
            return Settings.model_validate(common)
        except FileNotFoundError:
            continue
        except (ValueError, TypeError, KeyError, OSError) as exc:
            read_errors.append((name, type(exc).__name__))
    return Settings()


def write(name, value):
    directory.mkdir(exist_ok=True, parents=True)
    if isinstance(value, Settings):
        # The arena settings file is independent of the legacy games' configuration.
        extra=value.model_dump(include={"arena":True,"alerts":{"arena","arenaEvents"}})
        write_json("arena-"+name,json.dumps(extra).encode())
        payload=value.model_dump_json(exclude={"arena":True,"alerts":{"arena","arenaEvents"}})
    else:
        payload=value.model_dump_json()
    write_json(name,payload.encode())


def write_json(name, data):
    with tempfile.NamedTemporaryFile(dir=directory, delete=False) as f:
        try:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
            os.replace(f.name, directory / name)
        finally:
            Path(f.name).unlink(missing_ok=True)


settings = load()
lock = asyncio.Lock()


class Notice(Model):
    game: Literal["cs", "tavern", "arena"]
    time: str = Field(max_length=40)
    title: str = Field(max_length=64)
    count: int = Field(default=1, gt=0)


BatchId = Annotated[str, Field(pattern=r"^[a-f0-9-]{36}$")]
Recent = Annotated[list[BatchId], Field(max_length=32)]


class Inbox(Model):
    version: Literal[1] = 1
    items: list[Notice] = Field(default_factory=list, max_length=100)
    confirmed: dict[Game, Recent] = Field(default_factory=dict)


class Batch(Model):
    id: BatchId
    counts: dict[str, int] = Field(max_length=len(categories))

    @model_validator(mode="after")
    def valid(self):
        if (
            not self.counts
            or set(self.counts) - set(categories)
            or any(v < 1 for v in self.counts.values())
        ):
            raise ValueError("invalid batch")
        return self


def load_inbox():
    try:
        box = Inbox.model_validate_json((directory / "notifications.json").read_bytes())
    except FileNotFoundError:
        box = Inbox()
    except (OSError, ValueError) as exc:
        read_errors.append(("notifications.json", type(exc).__name__))
        box = Inbox()
    return deque((item.model_dump() for item in box.items), maxlen=100), box.confirmed


history, confirmed = load_inbox()
inbox_error = False
last = {}
audit = logging.Logger("game-manager")
state = {
    g: dict(status="Остановлена", restarts=0, rooms=None, connections=None)
    for g in games
}
clients = {}
paused = {g for g in games if not getattr(settings, g).auto}
restart = set()
limited = set()
draining = set()


@atexit.register
def close_audit():
    for handler in audit.handlers[:]:
        audit.removeHandler(handler)
        handler.close()


def record(g, title, **fields):
    row = dict(time=local_now().isoformat(timespec="seconds"), game=g, title=title)
    try:
        if not audit.handlers:
            directory.mkdir(exist_ok=True, parents=True)
            audit.addHandler(
                RotatingFileHandler(
                    directory / "audit.log", maxBytes=1048576, backupCount=3
                )
            )
        audit.info(json.dumps({**row, **fields}, ensure_ascii=False))
    except OSError:
        pass


def suppression(g, title):
    a = settings.alerts
    if not a.enabled:
        return "Все игровые уведомления выключены"
    if not getattr(a, g):
        return "Уведомления этой игры выключены"
    minute = local_now().strftime("%H:%M")
    quiet = (
        a.start <= minute < a.end
        if a.start <= a.end
        else minute >= a.start or minute < a.end
    )
    if quiet:
        return "Сейчас действуют тихие часы"
    if a.only and title not in critical:
        return "Включён режим «Только критические»"
    if title != "Тест" and title not in getattr(a, g + "Events"):
        return "Категория выключена"
    if (
        title != "Тест"
        and time.monotonic() - last.get((g, title), float("-inf")) < a.repeat
    ):
        return "Повтор подавлен"
    return None


def deliver(g, counts, batch_id=None):
    """Single ASGI worker. Atomically replace receipts and visible rows together."""
    global inbox_error
    if batch_id and batch_id in confirmed.get(g, ()):
        return None
    staged = deque(history, maxlen=100)
    receipts = dict(confirmed)
    if batch_id:
        receipts[g] = [batch_id, *confirmed.get(g, [])[:31]]
    sent = []
    reason = None
    for title, count in counts.items():
        reason = suppression(g, title)
        if reason:
            continue
        staged.appendleft(
            dict(
                game=g,
                title=title,
                count=count,
                time=local_now().isoformat(timespec="seconds"),
            )
        )
        sent.append((g, title))
    if sent or batch_id:
        try:
            write("notifications.json", Inbox(items=list(staged), confirmed=receipts))
        except OSError:
            if not inbox_error:
                record(g, "Ошибка записи", file="notifications.json")
            inbox_error = True
            return "Не удалось записать историю уведомлений"
        inbox_error = False
        history.clear()
        history.extend(staged)
        confirmed.update(receipts)
        for key in sent:
            last[key] = time.monotonic()
    return reason


def event(g, title, **fields):
    record(g, title, **fields)
    return deliver(g, {title: fields.get("count", 1)})


def receive_batch(g, raw):
    if not raw:
        return
    batch = Batch.model_validate(raw)
    if batch.id in confirmed.get(g, ()):
        return
    deliver(g, batch.counts, batch.id)
    if batch.id in confirmed.get(g, ()):
        for title, count in batch.counts.items():
            record(g, title, count=count, batch=batch.id)


for filename, reason in read_errors:
    event("tavern", "Ошибка чтения настроек", file=filename, reason=reason)
read_errors.clear()


def stopped(g):
    p = getattr(settings, g)
    if not p.enabled and g not in draining:
        return "Отключена администратором"
    if g in paused:
        return "Остановлена"
    if g not in clients:
        draining.discard(g)
        if not p.enabled:
            return "Отключена администратором"
        if not p.available():
            return "Недоступна по расписанию"
        if g in limited and settings.guard.mode == "drain":
            return "Перегрузка"
    return None


control = {g: asyncio.Lock() for g in games}


async def sync(g, command=None):
    async with control[g]:
        return await _sync(g, command)


async def _sync(g, command):
    client = clients[g]
    p = getattr(settings, g)
    mode = settings.guard.mode if g in limited else None
    drain = not p.enabled or not p.available() or mode == "drain"
    policy = dict(p.model_dump(), block=drain or mode == "start")
    if drain or mode == "join":
        policy.update(create=False, join=False)
    if (not p.enabled and g not in draining) or (not p.available() and p.force):
        command = {"action": "purge"}
    result = await client.post(
        "/_manager",
        json=dict(
            policy=policy,
            command=command,
            ack=confirmed[g][0] if confirmed.get(g) else None,
        ),
        timeout=3,
    )
    result.raise_for_status()
    data = result.json()
    s = state[g]
    rows = data["rooms"]
    receive_batch(g, data.pop("batch", None))

    s.update(data)
    if drain and (
        (not p.enabled and g not in draining)
        or (not p.available() and p.force)
        or not any(r["active"] for r in rows)
    ):
        draining.discard(g)
        return False
    s["status"] = (
        "Ожидает завершения матчей"
        if drain
        else "Временно ограничена"
        if mode
        else "Работает"
    )
    return True


async def profile_admin(actor=Depends(active_root), conn=Depends(get_db_connection)):
    uid = await conn.fetchval(
        "SELECT id FROM public.argus_users WHERE lower(username)=lower($1) AND role='root' AND is_active",
        actor.username,
    )
    if uid is None:
        raise HTTPException(403)
    return uid


@router.get("/profiles")
async def profiles_table(response: Response, actor=Depends(profile_admin), conn=Depends(get_db_connection)):
    response.headers["Cache-Control"]="private, no-store"
    users = await conn.fetch("SELECT id,username FROM public.argus_users")
    profiles = {p["uid"]:p for p in await asyncio.to_thread(game_profiles.directory)}
    rows = [dict(login=u["username"], **profiles.get(u["id"],{"uid":u["id"]})) for u in users]
    report = await asyncio.to_thread(game_ratings.boards,actor,[],True)
    return dict(rows=rows,report=report)


@router.get("/profiles/{uid}")
async def profile_history(uid:int,response:Response,actor=Depends(profile_admin)):
    response.headers["Cache-Control"]="private, no-store"
    return await asyncio.to_thread(game_profiles.get,uid,True)


@router.post("/profiles/{uid}",dependencies=[Depends(same_origin)])
async def profile_permission(uid:int,body:profile_api.Action,actor=Depends(profile_admin)):
    if body.action not in ("approve","reject","grant","revoke"):
        raise HTTPException(403)
    return await profile_api.act(uid,actor,body,True)



@router.get("")
async def snapshot(response: Response, actor=Depends(profile_admin), conn=Depends(get_db_connection)):
    games_view = {g: dict(info) for g,info in state.items()}
    if any(info.get("rooms") for info in games_view.values()):
        profiles = await asyncio.to_thread(game_profiles.directory)
        users = await conn.fetch("SELECT id,username FROM public.argus_users WHERE id=ANY($1::bigint[])",
                                 [p["uid"] for p in profiles])
        logins = {u["id"]: u["username"] for u in users}
        labels = {p["public"]: f"{p['nick']} ({logins.get(p['uid'], '—')})" for p in profiles}
        for game, info in games_view.items():
            if not info.get("rooms"):
                continue
            info["rooms"] = [dict(room) for room in info["rooms"]]
            for room in info["rooms"]:
                ids = room.get("accountIds", []) if game == "tavern" else room["members"]
                room.setdefault("memberIds", room["members"])
                room["members"] = [labels.get(k, "—") for k in ids]
                if game == "cs":
                    room["owner"] = labels.get(room.get("owner"), "—")
    response.headers["Cache-Control"] = "no-store"
    return dict(
        settings=settings,
        defaults=Settings(),
        games=games_view,
        history=list(history),
        inboxError=inbox_error,
        categories=categories,
        timezone=ARGUS_TIMEZONE,
        metrics=metrics,
        now=time.time(),
    )


@router.put("", dependencies=[Depends(same_origin)])
async def save(body: Settings, actor=Depends(require_root)):
    async with lock:
        if (
            "revision" not in body.model_fields_set
            or body.revision != settings.revision
        ):
            raise HTTPException(
                409,
                "Настройки уже изменены в другой вкладке. Обновите данные перед сохранением.",
            )
        for g in games:
            if getattr(body, g).enabled != getattr(settings, g).enabled:
                raise HTTPException(409, "Состояние изменилось. Обновите настройки")
        if "arena" not in body.model_fields_set:
            body=body.model_copy(update={"arena":settings.arena})
        await persist(body, actor)
    for g in games:
        if g in clients:
            try:
                await sync(g)
            except (httpx.HTTPError, KeyError):
                raise HTTPException(503, "Настройки сохранены, нет ответа службы")


async def persist(body, actor, soft=None):
    global settings
    if body != settings or soft is not None:
        body = body.model_copy(update={"revision": settings.revision + 1})
        try:
            await asyncio.to_thread(write, "backup.json", settings)
            await asyncio.to_thread(write, "settings.json", body)
        except OSError:
            event("tavern", "Ошибка записи")
            raise HTTPException(507, "Ошибка записи настроек")
        old, settings = settings, body
        for g in games:
            if getattr(old, g).enabled != getattr(body, g).enabled:
                paused.discard(g)
                draining.discard(g)
                event(
                    g,
                    "Включение" if getattr(body, g).enabled else "Отключение",
                    actor=actor.username,
                )
        if soft and soft in clients:
            draining.add(soft)
        event(
            "tavern",
            "Настройки",
            actor=actor.username,
            old=old.model_dump(),
            new=body.model_dump(),
        )


class Command(Model):
    action: Literal[
        "restart", "test", "close", "kick", "finish", "drain", "enable", "disable"
    ]
    code: str = Field(default="", pattern=r"^[A-Z0-9]{0,6}$")
    player: str = Field(default="", max_length=128)


@router.post("/{game}", dependencies=[Depends(same_origin)])
async def execute(game: Game, body: Command, actor=Depends(require_root)):
    action = body.action
    if action == "test":
        reason = event(game, "Тест")
        return {
            "delivered": reason is None,
            "message": (
                "Тестовое уведомление не отправлено. " + reason
                if reason
                else "Тестовое уведомление добавлено в историю"
            ),
        }
    if action in ("enable", "disable", "drain"):
        async with lock:
            copy = settings.model_copy(deep=True)
            getattr(copy, game).enabled = action == "enable"
            await persist(copy, actor, game if action == "drain" else None)
        paused.discard(game)
        if action == "drain" and game in clients:
            draining.add(game)
        else:
            draining.discard(game)
        if game in clients:
            try:
                await sync(game)
            except (httpx.HTTPError, KeyError):
                raise HTTPException(503, "Состояние сохранено, процесс не ответил")
    elif action == "restart":
        if not getattr(settings, game).enabled:
            raise HTTPException(409)
        paused.discard(game)
        if game in clients:
            restart.add(game)
    else:
        try:
            await sync(game, body.model_dump())
        except (KeyError, httpx.HTTPError):
            raise HTTPException(409, "Команда не выполнена")
    event(game, action, actor=actor.username, room=body.code)


metrics = {}
