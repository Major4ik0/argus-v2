import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from backend.app.cell_arena import skins


class CatalogTests(unittest.TestCase):
    def test_restart_restore_and_selection(self):
        with tempfile.TemporaryDirectory() as root, patch.object(
            skins, "DATA", Path(root)
        ):
            with skins.connection(True) as db:
                rows = skins.listing(db)
                self.assertEqual(len(rows), 5)
                self.assertLess(skins.usage(db), 1 << 20)
                key = rows[0]["id"]
                skins.choose(db, 17, key)
                self.assertEqual(skins.selected(db, 17)["id"], key)
                db.execute("UPDATE skins SET enabled=0 WHERE id=?", (key,))
                skins.delete(db, rows[1]["id"])
                tex, thumb = db.execute(
                    "SELECT texture,thumb FROM images LIMIT 1"
                ).fetchone()
                original = skins.usage(db)
                skins.put(db, "custom", "Своя", tex, thumb)
                self.assertEqual(skins.usage(db), original)
            with skins.connection(True) as db:
                self.assertIsNone(skins.selected(db, 17))
                self.assertEqual(len(skins.listing(db)), 4)
                skins.restore(db, rows[1]["id"])
                self.assertIsNone(skins.selected(db, 17))
                skins.restore(db)
                self.assertEqual(len(skins.listing(db)), 6)
