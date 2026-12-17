import datetime
import sys
import unittest
from pathlib import Path

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "kafedra/backend" if (root / "kafedra/backend").exists() else root / "kafedra_backend"))
from kafedra.calc.svodnaya import Row, Section, compute


class Ratios(unittest.TestCase):
    def test_staff_totals(self):
        def totals(*rows):
            return compute(list(rows), datetime.date(2026, 1, 1), {}).totals

        mil = Row(Section.MIL, "м-р", "Тест", 1, degree="ктн")
        civ = Row(Section.CIV, "ГП", "Тест 2", 1)
        for t in (totals(), totals(Row(Section.CIV, "ГП", "Тест", 0))):
            for key in ("AH34", "AI96", "O97", "AH97", "AI97", "L105", "L106", "L110"):
                self.assertIsNone(t[key])
        self.assertIsNone(totals()["L104"])
        self.assertIsNone(totals(mil)["AH96"])
        self.assertIsNone(totals(civ)["AI34"])
        self.assertEqual(totals(civ)["AH97"], 0)
        self.assertEqual(totals(mil, civ)["AH97"], 50)

