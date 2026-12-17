"""Recolour the periwinkle in one part into a set of colours.

Like hair_colours.py, but for a single layer (starter outfits, or anything
drawn in periwinkle). Ink, rim lights and other colours stay as they are.

Usage: python recolour.py part.png outdir/ <name> [hair|clothes]
Writes <outdir>/<name>-<colour>.png for each colour in the chosen set.
"""
import sys
import numpy as np
from PIL import Image

SETS = {
    "hair": {
        "black": (54, 50, 62), "dark-brown": (84, 54, 37), "brown": (132, 85, 50),
        "blonde": (238, 198, 118), "ginger": (208, 102, 46), "pink": (252, 92, 172),
        "teal": (32, 196, 186), "violet": (152, 86, 232), "orange": (255, 152, 46),
        "periwinkle": (103, 101, 213),
    },
    "clothes": {
        "red": (226, 60, 70), "pink": (250, 100, 176), "yellow": (250, 210, 60),
        "green": (72, 190, 90), "teal": (32, 186, 176), "blue": (60, 130, 230),
        "navy": (44, 56, 120), "violet": (140, 84, 220), "periwinkle": (103, 101, 213),
        "grey": (150, 150, 162), "white": (236, 236, 242), "black": (48, 46, 58),
    },
}
REF = np.array([103, 101, 213], float)  # the flat periwinkle ChatGPT draws
lin = lambda c: (np.asarray(c, float) / 255) ** 2.2
unlin = lambda c: np.clip(c, 0, 1) ** (1 / 2.2) * 255
lum = lambda c: (c * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)

src, outdir, name = sys.argv[1:4]
palette = SETS[sys.argv[4] if len(sys.argv) > 4 else "clothes"]
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
peri = (a > 0) & (h > 210) & (h < 270) & (s > 0.2)
for colour, value in palette.items():
    new = unlin(lin(value) * (lum(lin(rgb)) / lum(lin(REF))))
    out = rgb.copy()
    out[peri] = new[peri]
    Image.fromarray(np.dstack([out, a]).astype(np.uint8), "RGBA").save(f"{outdir}/{name}-{colour}.png")
print(f"{len(palette)} colours written for {name}")
