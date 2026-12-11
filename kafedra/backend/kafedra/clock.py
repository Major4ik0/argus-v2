"""Calendar dates for standalone Kafedra and the integrated ARGUS module."""

from datetime import datetime, timezone
from os import environ
from zoneinfo import ZoneInfo

try:
    from app.core.time_format import local_today, time_snapshot
except ModuleNotFoundError as exc:
    if exc.name not in {"app", "app.core", "app.core.time_format"}:
        raise
    _zone = ZoneInfo(environ.get("ARGUS_TIMEZONE", "Europe/Moscow"))

    def local_today():
        return datetime.now(_zone).date()

    def time_snapshot():
        now = datetime.now(timezone.utc)
        return {"timezone": _zone.key, "utc": now.isoformat(), "local": now.astimezone(_zone).isoformat()}
