"""Lift eyes, brows and mouth off a face drawn on the little-kid base.

The face must already be placed on the frame (place_base.py). Skin, skin
shading and halftone dots are removed; ink lines, eye whites, irises and
highlights are kept. Writes <outdir>/eyes.png, brows.png and mouth.png.

Usage: python lift_features.py placed-face.png outdir/
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, outdir = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
H, W = a.shape
yy, xx = np.mgrid[0:H, 0:W]

white = (v > 0.80) & (s < 0.35)                       # eye whites and highlights
ink = v < 0.30                                        # black ink lines
skinlike = (s > 0.22) & (v >= 0.30) & ((h < 45) | (h > 340)) & ~white
keep = (a > 0) & ~skinlike

# Drop halftone dots and specks: keep only sizeable connected shapes.
lab, n = ndimage.label(keep)
sizes = ndimage.sum(keep, lab, range(1, n + 1))
keep = np.isin(lab, 1 + np.where(sizes >= 40)[0])

regions = {
    "brows": (yy >= 330) & (yy <= 418) & (xx >= 360) & (xx <= 664),
    "eyes": (yy > 405) & (yy <= 490) & (xx >= 362) & (xx <= 662),
    "mouth": (yy >= 532) & (yy <= 592) & (xx >= 440) & (xx <= 584),
}
for name, region in regions.items():
    m = keep & region
    out = np.dstack([rgb, np.where(m, 255, 0)]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(f"{outdir}/{name}.png")
    print(name, "pixels", int(m.sum()))
