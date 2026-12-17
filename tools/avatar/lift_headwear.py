"""Lift a hat, headband or face gear off the bald face it was drawn on.

Finds the item by comparing with the same bald face without it (both placed
on the frame), so it works for any colour. Writes <outdir>/item.png, and for
hats <outdir>/hair-hide.png: the hair to hide while the hat is worn (under
the hat, and anything poking up above it).

Usage: python lift_headwear.py placed.png bald-face-placed.png outdir/ [hat|band|eyes]
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, ref_src, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
kind = sys.argv[4] if len(sys.argv) > 4 else "hat"
im = np.array(Image.open(src).convert("RGBA")).astype(float)
ref = np.array(Image.open(ref_src).convert("RGBA")).astype(float)
a, ra = im[..., 3] > 128, ref[..., 3] > 128

# Composite both over mid grey so transparent areas compare fairly.
def flat(x):
    al = x[..., 3:4] / 255
    return x[..., :3] * al + 128 * (1 - al)
diff = np.abs(flat(im) - flat(ref)).max(-1)
changed = (diff > 60) & a
changed = ndimage.binary_opening(changed, iterations=1)
lab, n = ndimage.label(ndimage.binary_closing(changed, iterations=3))
sizes = ndimage.sum(changed, lab, range(1, n + 1))
item = np.isin(lab, 1 + np.where(sizes >= 300)[0])
item = ndimage.binary_fill_holes(item) & a
if kind == "eyes":
    # Lenses: keep what changed (frames, tint), and let the eyes show through.
    pass
rgb = im[..., :3]
out = np.dstack([np.where(item[..., None], rgb, 0), np.where(item, 255, 0)]).astype(np.uint8)
Image.fromarray(out, "RGBA").save(f"{outdir}/item.png")
print(f"item: {int(item.sum())} px")

if kind == "hat":
    # Hide hair under the hat and everywhere above its brim, out to the edges
    # of the image, so tall styles (buns, ponytails, spikes) don't poke out
    # in slivers. The brim line is the hat's lower edge, carried flat past
    # its sides.
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    cols = np.where(item.any(0))[0]
    bottom = np.zeros(a.shape[1])
    for x in cols:
        bottom[x] = np.where(item[:, x])[0].max()
    # The brim at the hat's sides is its lowest point there; take the lower
    # rim of the hat near each side as the line to carry outwards.
    left, right = cols.min(), cols.max()
    edge = max(8, (right - left) // 10)
    left_y = np.median(bottom[left:left + edge])
    right_y = np.median(bottom[right - edge:right + 1])
    bottom[:left] = left_y
    bottom[right + 1:] = right_y
    bottom = ndimage.uniform_filter1d(bottom, 9)
    hide = item | (yy < bottom[None, :] - 6)
    Image.fromarray(np.where(hide, 255, 0).astype(np.uint8), "L").save(f"{outdir}/hair-hide.png")
    print(f"hair-hide: {int(hide.sum())} px")
