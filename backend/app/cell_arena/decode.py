"""One disposable Pillow process per upload. Input bytes are supplied on stdin."""

import ctypes
import errno
import re
import io
import math
import resource
import struct
import sys
import warnings

resource.setrlimit(resource.RLIMIT_AS, (384 << 20, 384 << 20))
resource.setrlimit(resource.RLIMIT_CPU, (4, 4))
from PIL import Image, ImageOps
import pillow_heif

pillow_heif.options.DECODE_THREADS = 1
pillow_heif.register_heif_opener()

Image.MAX_IMAGE_PIXELS = 16_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)


def rasterize_svg(raw):
    from defusedxml.ElementTree import fromstring
    from xml.etree.ElementTree import tostring
    from resvg_py import svg_to_bytes
    Image.init()
    # Default-deny syscall filter. All native modules are loaded before parsing.
    lib=ctypes.CDLL("libseccomp.so.2")
    lib.seccomp_init.argtypes=[ctypes.c_uint32]
    lib.seccomp_init.restype=ctypes.c_void_p
    lib.seccomp_rule_add.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_int,ctypes.c_uint]
    lib.seccomp_syscall_resolve_name.argtypes=[ctypes.c_char_p]
    lib.seccomp_load.argtypes=[ctypes.c_void_p]
    ctx=lib.seccomp_init(0x00050000 | errno.EPERM)
    if not ctx:
        raise RuntimeError("seccomp")
    for syscall in ("read","write","close","mmap","munmap","mremap","brk","mprotect",
                    "futex","clock_gettime","getrandom","getpid","gettid","sched_getaffinity",
                    "rt_sigaction","rt_sigprocmask","rt_sigreturn","sigaltstack","exit","exit_group",
                    "madvise","fstat","lseek","getrusage"):
        number=lib.seccomp_syscall_resolve_name(syscall.encode())
        if number>=0 and lib.seccomp_rule_add(ctx,0x7fff0000,number,0)!=0:
            raise RuntimeError("seccomp")
    if lib.seccomp_load(ctx)!=0:
        raise RuntimeError("seccomp")
    root=fromstring(raw,forbid_dtd=True,forbid_entities=True,forbid_external=True)
    ns="{http://www.w3.org/2000/svg}"
    if root.tag != ns+"svg": raise ValueError("svg")
    tags=set("svg g defs rect circle ellipse line polyline polygon path linearGradient radialGradient stop clipPath title desc".split())
    attrs=set("id width height viewBox preserveAspectRatio x y x1 y1 x2 y2 cx cy r rx ry fx fy d points transform opacity fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity clip-path offset stop-color stop-opacity gradientUnits gradientTransform".split())
    for count,node in enumerate(root.iter()):
        if count>4096 or node.tag.removeprefix(ns) not in tags:
            raise ValueError("SVG element")
        for key,value in node.attrib.items():
            if key not in attrs or ("url" in value.lower() and not re.fullmatch(r"url\(#[a-zA-Z_][\w.-]*\)",value)):
                raise ValueError("SVG attribute")
    bounds=root.get("viewBox","").replace(","," ").split()
    def dimension(name,index):
        value=root.get(name)
        return float(value.removesuffix("px")) if value else float(bounds[index])
    w,h=dimension("width",2),dimension("height",3)
    if not (0<w<=4096 and 0<h<=4096 and w*h<=Image.MAX_IMAGE_PIXELS):raise ValueError("SVG dimensions")
    return svg_to_bytes(svg_string=tostring(root, encoding="unicode"),width=max(1,round(w)),height=max(1,round(h)),skip_system_fonts=True)


def convert(raw, zoom, cx, cy):
    if not all(map(math.isfinite, (zoom, cx, cy))) or not (
        1 <= zoom <= 8 and 0 <= cx <= 1 and 0 <= cy <= 1
    ):
        raise ValueError("crop")
    import zipfile
    if len(raw)>10<<20 or zipfile.is_zipfile(io.BytesIO(raw)):
        raise ValueError("archive or oversized file")
    if raw.startswith(b"\x89PNG\r\n\x1a\n") and not raw.endswith(b"IEND\xaeB`\x82"):
        raise ValueError("PNG trailer")
    if raw.startswith(b"\xff\xd8") and not raw.endswith(b"\xff\xd9"):
        raise ValueError("JPEG trailer")
    if raw.startswith(b"RIFF") and int.from_bytes(raw[4:8],"little")+8!=len(raw):
        raise ValueError("RIFF size")
    if raw.lstrip(b"\xef\xbb\xbf \t\n\r").startswith(b"<"):
        raw=rasterize_svg(raw)
    with Image.open(
        io.BytesIO(raw),
        formats=["PNG", "JPEG", "WEBP", "GIF", "BMP", "TIFF", "ICO", "AVIF", "HEIF"],
    ) as image:
        if (
            max(image.size) > 4096
            or image.width * image.height > Image.MAX_IMAGE_PIXELS
        ):
            raise ValueError("dimensions")
        image = ImageOps.exif_transpose(image).convert("RGBA")
        side = max(1, round(min(image.size) / zoom))
        x = round(cx * (image.width - side))
        y = round(cy * (image.height - side))
        crop = image.crop((x, y, x + side, y + side))
        crop.info.clear()
        crop.thumbnail((512, 512), Image.Resampling.LANCZOS)
        outputs = []
        for item in (crop, crop.resize((128, 128), Image.Resampling.LANCZOS)):
            buf = io.BytesIO()
            item.save(buf, format="PNG", optimize=True)
            outputs.append(buf.getvalue())
        return outputs


if __name__ == "__main__":
    tex, thumb = convert(
        sys.stdin.buffer.read((10 << 20) + 1), *map(float, sys.argv[1:])
    )
    sys.stdout.buffer.write(struct.pack(">I", len(tex)) + tex + thumb)
