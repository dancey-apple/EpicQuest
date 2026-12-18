"""Lift periwinkle hair off a face drawn on the little-kid base.

The image must already be placed on the frame (place_like.py). Keeps the
periwinkle hair, its ink outline and strands, and its rim lights; removes
skin and the face. Splits it into front-hair (over the head) and back-hair
(around and behind it), using the master base's outline.

It also writes scalp-cut.png: the bits of the master head that would peek
out above this hairstyle (ChatGPT sometimes draws hair a little lower than
the master head's crown). The builder erases them from the base when this
hairstyle is worn.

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

# The hair body: periwinkle areas, closed up so strand lines inside are kept.
# Closing first lets clusters of periwinkle dots (stubble, faded sides) join
# into one area; stray specks still drop out by size.
closed = ndimage.binary_closing(peri, iterations=4)
lab, n = ndimage.label(closed)
sizes = ndimage.sum(closed, lab, range(1, n + 1))
body = ndimage.binary_fill_holes(np.isin(lab, 1 + np.where(sizes >= 300)[0])) & visible

# Its outline and rim lights: ink and rim pixels just around the body, but
# never the eyes and brows, which are separate parts.
features = (yy >= 360) & (yy <= 500) & (xx >= 360) & (xx <= 664)
ring = ndimage.binary_dilation(body, iterations=8) & ~body
# Skin inside the hair area (between stubble dots, at a parting) stays see-through.
hair = (body | (ring & (ink | rim) & ~features)) & ~skin

# Scalp that would peek out above the hair: in each column the hair covers,
# master-head pixels above the top of the hair (notches like partings are
# closed first, so they don't count as "above").
filled = ndimage.binary_fill_holes(ndimage.binary_closing(hair | body, iterations=12))
cols = filled.any(0)
hair_top = np.where(cols, filled.argmax(0), 0)
cut = base & (yy < hair_top[None, :]) & cols[None, :] & (yy < 380) & ~hair
cut = ndimage.binary_dilation(cut, iterations=1) & base & ~hair
# Black with the mask in alpha, so the app can erase it with a dest-out blend.
mask = np.zeros((*cut.shape, 4), np.uint8)
mask[..., 3] = np.where(cut, 255, 0)
Image.fromarray(mask, "RGBA").save(f"{outdir}/scalp-cut.png")
print(f"scalp-cut: {int(cut.sum())} px")

out = {"front-hair": hair & base, "back-hair": hair & ~base}
for name, m in out.items():
    img = np.dstack([np.where(m[..., None], rgb, 0), np.where(m, 255, 0)]).astype(np.uint8)
    Image.fromarray(img, "RGBA").save(f"{outdir}/{name}.png")
    print(f"{name}: {int(m.sum())} px")
