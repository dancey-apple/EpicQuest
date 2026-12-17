"""Lift periwinkle hair off a face drawn on the little-kid base.

The image must already be placed on the frame (place_like.py). Keeps the
periwinkle hair, its ink outline and strands, and its rim lights; removes
skin and the face. Splits it into front-hair (over the head) and back-hair
(around and behind it), using the master base's outline.

Usage: python lift_hair.py placed.png master-base.png outdir/
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, base_src, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
base = np.array(Image.open(base_src).convert("RGBA"))[..., 3] > 128

visible = a > 0
peri = visible & (h > 215) & (h < 265) & (s > 0.25) & (v > 0.30)
skin = visible & (h >= 6) & (h < 45) & (s > 0.22) & (v >= 0.30)
ink = visible & (v < 0.35)
rim = visible & (s > 0.4) & (v > 0.5) & (((h > 165) & (h < 205)) | ((h > 285) & (h < 340)))

# The hair body: periwinkle blobs, closed up so strand lines inside are kept.
lab, n = ndimage.label(peri)
sizes = ndimage.sum(peri, lab, range(1, n + 1))
peri = np.isin(lab, 1 + np.where(sizes >= 200)[0])
body = ndimage.binary_fill_holes(ndimage.binary_closing(peri, iterations=4)) & visible

# Its outline and rim lights: ink and rim pixels just around the body, but
# never the eyes and brows, which are separate parts.
features = (yy >= 360) & (yy <= 500) & (xx >= 360) & (xx <= 664)
ring = ndimage.binary_dilation(body, iterations=8) & ~body
hair = (body | (ring & (ink | rim) & ~features)) & ~skin

out = {"front-hair": hair & base, "back-hair": hair & ~base}
for name, m in out.items():
    img = np.dstack([np.where(m[..., None], rgb, 0), np.where(m, 255, 0)]).astype(np.uint8)
    Image.fromarray(img, "RGBA").save(f"{outdir}/{name}.png")
    print(f"{name}: {int(m.sum())} px")
