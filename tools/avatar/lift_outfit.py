"""Lift an outfit off a face drawn on the little-kid base.

The image must already be placed on the frame (place_like.py). Keeps
everything below the chin that isn't skin (the clothes, their ink and rim
lights), and writes <outdir>/outfit.png. Outfits must not use skin-like
colours (orange, tan, beige, peach, brown) or they'll be cut away.

Collars, manes and spikes that rise beside the head are kept: only the
head itself (the master base above the chin) is excluded.

Usage: python lift_outfit.py placed.png master-base.png outdir/
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

CHIN_Y = 628  # just below the chin line: the head above it is never clothing

src, base_src, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
base = np.array(Image.open(base_src).convert("RGBA"))[..., 3] > 128
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
yy = np.mgrid[0:a.shape[0], 0:a.shape[1]][0]
skin = (h >= 6) & (h < 45) & (s > 0.22) & (v >= 0.30) & (s < 0.75)
head = base & (yy < CHIN_Y)
head = ndimage.binary_dilation(head, iterations=3) & (yy < CHIN_Y)  # its outline too
cloth = (a > 0) & ~skin & ~head
# The clothes: big connected areas, with holes (buttons, patches) filled in,
# but never the skin of the neck.
lab, n = ndimage.label(ndimage.binary_closing(cloth, iterations=2))
sizes = ndimage.sum(cloth, lab, range(1, n + 1))
big = np.isin(lab, 1 + np.where(sizes >= 400)[0])
garment = ndimage.binary_fill_holes(big) & (a > 0) & ~(skin & ~big)
# Bottom rows: the base runs a few px lower than ChatGPT's image; extend the
# last row of the clothes down so no skin shows under them.
last = np.where(garment.any(1))[0].max()
for y in range(last + 1, min(last + 12, a.shape[0])):
    garment[y] = garment[last]
    rgb[y] = rgb[last]
out = np.dstack([np.where(garment[..., None], rgb, 0), np.where(garment, 255, 0)]).astype(np.uint8)
Image.fromarray(out, "RGBA").save(f"{outdir}/outfit.png")
print(f"outfit: {int(garment.sum())} px, rows {np.where(garment.any(1))[0].min()}-{np.where(garment.any(1))[0].max()}")
