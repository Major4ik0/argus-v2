"""Only synthetic input. No camera, models, real student directory or database."""
import importlib.util
import sqlite3
import sys
import tempfile
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

SOURCE = Path(__file__).resolve().parents[1] / "app/journal"


def load(name, home, imports):
    spec = importlib.util.spec_from_file_location("fixture.journal."+name,SOURCE/(name+".py"))
    mod = importlib.util.module_from_spec(spec)
    mod.__file__ = str(home/"app/journal"/(name+".py"))
    with patch.dict(sys.modules, imports):
        spec.loader.exec_module(mod)
    return mod


class Journal(unittest.TestCase):
    def setUp(self):
        self.home = Path(self.enterContext(tempfile.TemporaryDirectory()))

    def test_manual_wins(self):
        clock = Mock()
        clock.local_now.return_value = datetime(2026,1,2,3,4,5)
        db = load("database", self.home, {"fixture.core.time_format":clock})
        db.init_db()
        def mark(index):
            if index == 4:
                db.mark_attendance("Fixture","2026-01-02","absent","manual")
            else:
                db.mark_attendance("Fixture","2026-01-02",automatic=True)
        with ThreadPoolExecutor(5) as pool:
            list(pool.map(mark,range(12)))
        with closing(sqlite3.connect(db.DB_NAME)) as conn:
            self.assertEqual(conn.execute("SELECT status,reason,time FROM attendance").fetchall(),
                             [("absent","manual","03:04:05")])

    def test_stale_then_fresh_without_viewer(self):
        service = Mock()
        camera = load("camera", self.home, {
            "fixture.services.camera":SimpleNamespace(camera_service=service),
            "fixture.journal.database":Mock(), "cv2":Mock(), "numpy":Mock(),
        })
        cam = camera.JournalFaceRecognitionCamera(str(self.home))
        frame = SimpleNamespace(shape=(240,320,3))
        def detect(*args, **kwargs):
            cam.processing = False
            return []
        service.vision.detect_and_align.side_effect = detect
        queue = Mock()
        queue.get.side_effect = [(time.monotonic()-10,frame),(time.monotonic(),frame)]
        cam.frame_queue = queue
        cam.processing = True
        cam.process_frames()
        self.assertEqual((cam.infer_count,cam.dropped),(1,1))
        self.assertGreater(cam.cached_boxes_time,0)
        service.vision.detect_and_align.assert_called_once()

