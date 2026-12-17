"""Count copies and encodes for 300 synthetic frames. No model or camera."""
import ast
import threading
from pathlib import Path
from types import SimpleNamespace


class Frame:
    copies = 0
    encodes = 0

    def copy(self):
        self.copies += 1
        return self

    def encode(self, *args):
        self.encodes += 1
        return True, memoryview(b"jpeg")


source = Path(__file__).resolve().parents[1] / "backend/app/journal/camera.py"
tree = ast.parse(source.read_text(encoding="utf-8"))
methods = [node for node in ast.walk(tree) if isinstance(node, ast.FunctionDef)
           and node.name == "get_jpeg_frame"]
exec(compile(ast.Module(body=methods, type_ignores=[]), str(source), "exec"))
for count in (1, 4, 8):
    frame = Frame()
    cv2 = SimpleNamespace(imencode=frame.encode, IMWRITE_JPEG_QUALITY=1)
    camera = SimpleNamespace(touch_viewer=lambda: None, frame_lock=threading.Lock(),
                             jpeg_lock=threading.Lock(), jpeg_source=None, jpeg_bytes=None,
                             jpeg_count=0)
    for _ in range(300):
        camera.output_frame = Frame()
        for viewer in range(count):
            assert get_jpeg_frame(camera) == b"jpeg"
    print(count, "viewers", frame.encodes, "encodes")

