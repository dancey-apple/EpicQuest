"""Remove a solid black background from a drawing whose outlines are black too.

The background and the ink are both pure black, so colour alone can't tell
them apart. Instead the outline is rebuilt: everything coloured is kept,
plus black within OUTLINE px of it (the measured width of the drawings'
black outline), plus the silhouette of a reference cut-out with the same
framing, which restores the face and shoulders exactly.

Usage: python remove_black_background.py in.png reference-cutout.png out.png
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

OUTLINE = 11.5  # px at ChatGPT's 1254 px size; measured on clean drawings

src, ref_src, dst = sys.argv[1], sys.argv[2], sys.argv[3]
rgb = np.array(Image.open(src).convert("RGB"))
ref = np.array(Image.open(ref_src).convert("RGBA"))[..., 3]
if ref.shape != rgb.shape[:2]:
    sys.exit("The reference isn't the same size, so its framing can't match.")
hsv = np.array(Image.fromarray(rgb).convert("HSV")).astype(float)
s, v = hsv[..., 1] / 255, hsv[..., 2] / 255
coloured = (v > 0.35) & (s > 0.2)
coloured |= v > 0.8  # whites: teeth, eye whites, highlights
# Ignore isolated specks so they don't grow their own outlines.
lab, n = ndimage.label(coloured)
sizes = ndimage.sum(coloured, lab, range(1, n + 1))
coloured = np.isin(lab, 1 + np.where(sizes >= 30)[0])
dist = ndimage.distance_transform_edt(~ndimage.binary_fill_holes(coloured))
alpha = np.clip((OUTLINE + 1 - dist), 0, 1) * 255
alpha = np.maximum(alpha, ref.astype(float))
Image.fromarray(np.dstack([rgb, alpha.astype(np.uint8)]), "RGBA").save(dst)
print(f"kept {int((alpha > 128).sum())} px")
