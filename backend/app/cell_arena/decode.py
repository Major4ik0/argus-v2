"""One disposable Pillow process per upload. Input bytes are supplied on stdin."""
import io
import math
import resource
import struct
import sys
import warnings

resource.setrlimit(resource.RLIMIT_AS, (384 << 20, 384 << 20))
resource.setrlimit(resource.RLIMIT_CPU, (4, 4))
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 16_000_000
warnings.simplefilter("error", Image.DecompressionBombWarning)


def convert(raw, zoom, cx, cy):
    if not all(map(math.isfinite,(zoom,cx,cy))) or not (1 <= zoom <= 8 and 0 <= cx <= 1 and 0 <= cy <= 1):
        raise ValueError("crop")
    with Image.open(io.BytesIO(raw), formats=["PNG","JPEG","WEBP","GIF","BMP","TIFF","ICO"]) as image:
        if max(image.size)>4096 or image.width*image.height>Image.MAX_IMAGE_PIXELS:
            raise ValueError("dimensions")
        image = ImageOps.exif_transpose(image).convert("RGBA")
        side=max(1,round(min(image.size)/zoom))
        x=round(cx*(image.width-side))
        y=round(cy*(image.height-side))
        crop=image.crop((x,y,x+side,y+side))
        crop.info.clear()
        crop.thumbnail((512,512), Image.Resampling.LANCZOS)
        outputs=[]
        for item in (crop,crop.resize((128,128),Image.Resampling.LANCZOS)):
            buf=io.BytesIO()
            item.save(buf,format="PNG", optimize=True)
            outputs.append(buf.getvalue())
        return outputs


if __name__=="__main__":
    tex,thumb=convert(sys.stdin.buffer.read((10<<20)+1),*map(float,sys.argv[1:]))
    sys.stdout.buffer.write(struct.pack(">I",len(tex))+tex+thumb)
