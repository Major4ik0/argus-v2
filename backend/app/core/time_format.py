"""ARGUS wall time and serialization of absolute timestamps."""

import os
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

ARGUS_TIMEZONE = os.environ.get("ARGUS_TIMEZONE", "Europe/Moscow").strip()
try:
    ARGUS_ZONE = ZoneInfo(ARGUS_TIMEZONE)
except (ValueError, ZoneInfoNotFoundError) as exc:
    raise RuntimeError(f"Invalid ARGUS_TIMEZONE: {ARGUS_TIMEZONE!r}") from exc


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def local_now() -> datetime:
    return utc_now().astimezone(ARGUS_ZONE)


def local_today() -> date:
    return local_now().date()


def local_day_start(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=ARGUS_ZONE).astimezone(timezone.utc)


def wall_time_to_utc(value: datetime) -> datetime:
    """Interpret offset-free form input in the configured ARGUS zone."""
    if value.tzinfo is None:
        local = value.replace(tzinfo=ARGUS_ZONE)
        utc = local.astimezone(timezone.utc)
        if utc.astimezone(ARGUS_ZONE).replace(tzinfo=None) != value:
            raise ValueError("Local time does not exist in ARGUS_TIMEZONE")
        return utc
    return value.astimezone(timezone.utc)


def as_utc(value: datetime) -> datetime:
    # Legacy timestamp columns in the default deployment store UTC wall time.
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def iso_timestamp(value: datetime | None) -> str:
    return as_utc(value).isoformat() if value is not None else ""


def local_iso_timestamp(value: datetime) -> str:
    return as_utc(value).astimezone(ARGUS_ZONE).isoformat()


def format_local_timestamp(value: datetime | None, fmt: str = "%Y-%m-%d %H:%M:%S") -> str:
    return as_utc(value).astimezone(ARGUS_ZONE).strftime(fmt) if value is not None else ""


def time_snapshot() -> dict[str, str]:
    now = utc_now()
    return {
        "timezone": ARGUS_TIMEZONE,
        "utc": iso_timestamp(now),
        "local": local_iso_timestamp(now),
    }
