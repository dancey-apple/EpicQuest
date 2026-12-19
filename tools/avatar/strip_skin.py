"""Remove skin-coloured pixels (lit and shadow tones, with halftone dots) from face layers.

Skin left in a feature layer shows as a patch of the wrong tone once the
layer sits on another skin tone. The base underneath shows through instead.

Usage: python strip_skin.py placed-face.png layer.png [layer.png ...]
(layers are overwritten; skin colours are sampled from the placed face)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src = np.array(Image.open(sys.argv[1]).convert("RGBA")).astype(float)
# lit cheek (left of the face) and shadow cheek (right), sampled below the eyes
lit = np.median(src[430:470, 400:440, :3].reshape(-1, 3), 0)
shade_px = src[430:470, 580:620, :3].reshape(-1, 3)
shade_px = shade_px[shade_px.mean(1) > 70]  # ignore halftone dots
shade = np.median(shade_px, 0)
print("lit", lit.astype(int), "shadow", shade.astype(int))
for p in sys.argv[2:]:
    a = np.array(Image.open(p).convert("RGBA")).astype(float)
    rgb = a[..., :3]
    skin = np.zeros(a.shape[:2], bool)
    for ref in (lit, shade):
        lum = rgb.sum(-1) / ref.sum()
        dist = np.abs(rgb - ref * lum[..., None]).sum(-1)
        skin |= (dist < 40) & (lum > 0.6) & (lum < 1.35)
    skin &= a[..., 3] > 0
    # halftone dots sitting inside removed skin go too
    region = ndimage.binary_closing(skin, iterations=2) & (a[..., 3] > 0)
    dots = region & ~skin & (rgb.mean(-1) < 110)
    small = np.zeros_like(dots)
    lab, n = ndimage.label(dots)
    if n:
        sizes = ndimage.sum(dots, lab, range(1, n + 1))
        small = np.isin(lab, 1 + np.where(sizes <= 12)[0])
    a[skin | small, 3] = 0
    m = a[..., 3] > 0
    lab, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        a[np.isin(lab, 1 + np.where(sizes < 8)[0]), 3] = 0
    a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a.astype(np.uint8)).save(p)
    print(p.rsplit("/", 1)[-1], "removed", int((skin | small).sum()))
