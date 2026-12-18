import io
import struct
import subprocess
import sys
import unittest
from pathlib import Path
from PIL import Image
import pillow_heif

WORKER = Path(__file__).resolve().parents[1] / "app/cell_arena/decode.py"


class DecoderTests(unittest.TestCase):
    def decode(self, raw):
        return subprocess.run(
            [sys.executable, "-I", str(WORKER), "1", ".5", ".5"],
            input=raw,
            capture_output=True,
            timeout=8,
        )

    def test_formats(self):
        pillow_heif.register_heif_opener()
        for fmt in ("PNG", "JPEG", "WEBP", "GIF", "BMP", "TIFF", "ICO", "AVIF", "HEIF"):
            with self.subTest(fmt=fmt):
                buf = io.BytesIO()
                Image.new("RGB", (48, 32), (30, 155, 90)).save(buf, format=fmt)
                proc = self.decode(buf.getvalue())
                self.assertEqual(proc.returncode, 0, proc.stderr)
                size = struct.unpack(">I", proc.stdout[:4])[0]
                outputs = (proc.stdout[4 : 4 + size], proc.stdout[4 + size :])
                for raw, limit in zip(outputs, (32, 128)):
                    with Image.open(io.BytesIO(raw)) as clean:
                        self.assertEqual(clean.format, "PNG")
                        self.assertEqual(clean.mode, "RGBA")
                        self.assertLessEqual(max(clean.size), limit)

    def test_static_svg(self):
        image=b'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="13" fill="#4180bd"/></svg>'
        result=self.decode(image)
        self.assertEqual(result.returncode,0,result.stderr)
        size=struct.unpack(">I",result.stdout[:4])[0]
        with Image.open(io.BytesIO(result.stdout[4:4+size])) as png:
            self.assertEqual(png.getpixel((16,16)),(65,128,189,255))
            self.assertEqual(png.getpixel((0,0))[3],0)

    def test_invalid_inputs(self):
        oversized = io.BytesIO()
        Image.new("L", (4097, 1)).save(oversized, format="PNG")
        for raw in (b"unrecognized", b"<svg/>", oversized.getvalue()):
            self.assertNotEqual(self.decode(raw).returncode, 0)
