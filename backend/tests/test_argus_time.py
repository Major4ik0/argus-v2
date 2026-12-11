import os
import subprocess
import sys
import unittest


class TimeZoneTests(unittest.TestCase):
    def run_in_zone(self, zone, code):
        result = subprocess.run(
            [sys.executable, "-c", code],
            env={**os.environ, "ARGUS_TIMEZONE": zone, "TZ": "America/Los_Angeles"},
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_moscow_midnight_and_legacy_utc(self):
        self.run_in_zone("Europe/Moscow", """
from datetime import date, datetime, timezone
from backend.app.core.time_format import (
    format_local_timestamp, iso_timestamp, local_day_start,
    local_iso_timestamp, time_snapshot, wall_time_to_utc,
)
wall_time = datetime(2026, 12, 12, 0, 5)
utc = datetime(2026, 12, 11, 21, 5, tzinfo=timezone.utc)
assert wall_time_to_utc(wall_time) == utc
assert wall_time_to_utc(datetime.fromisoformat('2026-12-12T00:05:00+03:00')) == utc
assert local_day_start(date(2026, 12, 12)) == utc.replace(minute=0)
assert iso_timestamp(utc.replace(tzinfo=None)) == '2026-12-11T21:05:00+00:00'
assert local_iso_timestamp(utc) == '2026-12-12T00:05:00+03:00'
assert format_local_timestamp(utc) == '2026-12-12 00:05:00'
sample = time_snapshot()
assert datetime.fromisoformat(sample['utc']) == datetime.fromisoformat(sample['local'])
""")

    def test_utc_independent_of_host_zone(self):
        self.run_in_zone("UTC", """
from datetime import date, datetime, timezone
from backend.app.core.time_format import local_day_start, local_iso_timestamp, wall_time_to_utc
instant = datetime(2026, 12, 12, 0, 0, tzinfo=timezone.utc)
assert local_day_start(date(2026, 12, 12)) == instant
assert local_iso_timestamp(instant) == '2026-12-12T00:00:00+00:00'
assert wall_time_to_utc(instant.replace(tzinfo=None)) == instant
""")

    def test_nonexistent_wall_time(self):
        self.run_in_zone("Europe/Berlin", """
from datetime import datetime
from backend.app.core.time_format import wall_time_to_utc
try:
    wall_time_to_utc(datetime(2026, 3, 29, 2, 30))
except ValueError:
    pass
else:
    raise AssertionError('Expected invalid local time')
""")
