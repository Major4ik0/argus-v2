"""Reproduce the original Cell Arena factory art. Build-time tool only."""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "backend/app/cell_arena/factory"
SIZE = 384
rng = np.random.default_rng(22698)
y, x = np.mgrid[-1 : 1 : complex(SIZE), -1 : 1 : complex(SIZE)]
z = np.sqrt(np.maximum(0, 1 - x * x - y * y))
light = np.clip(0.64 + 0.40 * z - 0.16 * x - 0.20 * y, 0.36, 1.16)


def noise(scale):
    tile = Image.fromarray(rng.integers(0, 256, (scale, scale), dtype=np.uint8))
    return np.asarray(tile.resize((SIZE, SIZE), Image.Resampling.BICUBIC)) / 255


grain = noise(112)
cloud = noise(6) * 0.55 + noise(14) * 0.30 + noise(38) * 0.15
catalog = {}


def save(key, title, field, stops, colors):
    pixels = np.stack(
        [np.interp(field, stops, channel) * light for channel in zip(*colors)], axis=2
    )
    image = Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).convert("RGBA")
    image.putalpha(
        Image.fromarray(np.uint8(np.clip((1 - np.hypot(x, y)) * SIZE, 0, 1) * 255))
    )
    skin_id = "starter-" + key
    image.save(OUT / (skin_id + ".png"), optimize=True)
    image.resize((128, 128), Image.Resampling.LANCZOS).save(
        OUT / (skin_id + "-128.png"), optimize=True
    )
    catalog[skin_id] = title


def facets(warp):
    a = x + warp * (cloud - 0.5)
    b = y + warp * (noise(7) - 0.5)
    distances = np.stack(
        [(a - u) ** 2 + (b - v) ** 2 for u, v in rng.uniform(-1.2, 1.2, (40, 2))]
    )
    nearest = np.partition(distances, 1, axis=0)
    return nearest[1] - nearest[0], np.argmin(distances, axis=0)


cracks, _ = facets(0.42)
save(
    "lava",
    "Лава",
    np.exp(-cracks * 130) + 0.09 * grain,
    [0, 0.10, 0.24, 0.55, 0.86, 1.08],
    [
        (19, 15, 23),
        (59, 42, 45),
        (104, 29, 18),
        (228, 48, 8),
        (255, 142, 18),
        (255, 230, 106),
    ],
)
stars = (rng.random(x.shape) > 0.996) * rng.uniform(0.32, 0.68, x.shape)
save(
    "space",
    "Космос",
    cloud * 0.65 + 0.26 * np.exp(-(((y + 0.62 * x + cloud - 0.6) * 3.2) ** 2)) + stars,
    [0.08, 0.32, 0.49, 0.62, 0.77, 1],
    [
        (5, 10, 31),
        (15, 29, 70),
        (56, 44, 106),
        (105, 62, 151),
        (93, 167, 202),
        (240, 243, 255),
    ],
)
# Orthographic projection of original hand-drawn continental outlines.
atlas = Image.new("L", (720, 360))
draw = ImageDraw.Draw(atlas)
for polygon in [
    [
        (-17, 15),
        (-12, 29),
        (0, 36),
        (12, 37),
        (31, 31),
        (35, 22),
        (44, 12),
        (51, 11),
        (42, -2),
        (40, -14),
        (32, -30),
        (20, -35),
        (12, -18),
        (9, 2),
        (-5, 5),
    ],
    [
        (-10, 36),
        (-9, 44),
        (-2, 44),
        (-5, 49),
        (7, 54),
        (10, 58),
        (8, 62),
        (26, 71),
        (32, 64),
        (22, 55),
        (33, 59),
        (58, 69),
        (90, 72),
        (138, 68),
        (164, 58),
        (135, 47),
        (125, 38),
        (121, 24),
        (106, 18),
        (103, 6),
        (90, 22),
        (78, 8),
        (70, 23),
        (55, 26),
        (47, 13),
        (36, 29),
        (25, 40),
        (15, 46),
        (12, 38),
        (5, 44),
    ],
    [
        (-81, 10),
        (-70, 12),
        (-48, 0),
        (-35, -6),
        (-44, -23),
        (-57, -38),
        (-69, -55),
        (-75, -41),
        (-72, -18),
    ],
    [
        (-166, 66),
        (-140, 70),
        (-115, 68),
        (-83, 72),
        (-52, 50),
        (-80, 28),
        (-88, 19),
        (-78, 9),
        (-96, 17),
        (-115, 30),
        (-126, 49),
    ],
    [(-55, 59), (-44, 61), (-18, 77), (-30, 84), (-64, 81)],
    [(44, -25), (50, -15), (49, -12), (44, -17)],
]:
    draw.polygon([((lon + 180) * 2, (90 - lat) * 2) for lon, lat in polygon], fill=255)
lat = np.arcsin(np.clip(-y * 0.94 + z * 0.342, -1, 1))
lon = np.arctan2(x, z * 0.94 + y * 0.342) + 0.15
land = (
    np.asarray(atlas)[
        np.clip(((np.pi / 2 - lat) * 360 / np.pi).astype(int), 0, 359),
        ((lon + np.pi) * 360 / np.pi).astype(int) % 720,
    ]
    > 0
)
earth = np.where(
    land,
    0.48 + 0.4 * cloud + 0.15 * np.exp(-(((lat - 0.38) * 7) ** 2)),
    0.12 + 0.25 * cloud,
)
save(
    "earth",
    "Земля",
    np.where(cloud > 0.77, 0.90 + grain * 0.08, earth),
    [0, 0.4, 0.48, 0.62, 0.8, 0.89, 1],
    [
        (8, 36, 81),
        (31, 119, 164),
        (32, 92, 66),
        (79, 135, 81),
        (186, 161, 96),
        (222, 200, 158),
        (246, 247, 239),
    ],
)
u, v = (x + y) * 15, (x - y) * 15
weave = np.where((np.floor(u) + np.floor(v)) % 2 == 0, u, v)
save(
    "carbon",
    "Карбон",
    np.sin(np.pi * (weave % 1)) * (0.62 + 0.23 * np.cos(weave * 32)) + 0.12 * grain,
    [0, 0.4, 1],
    [(15, 18, 24), (43, 48, 55), (87, 94, 101)],
)
cracks, faces = facets(0.10)
save(
    "ice",
    "Лёд",
    0.31 * cloud
    + 0.34 * rng.random(40)[faces]
    + 0.13 * (1 - y)
    + 0.34 * np.exp(-cracks * 180),
    [0, 0.32, 0.57, 0.79, 1],
    [(26, 80, 138), (51, 143, 194), (125, 207, 230), (196, 240, 246), (245, 254, 255)],
)
(OUT / "catalog.json").write_text(
    json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"
)
