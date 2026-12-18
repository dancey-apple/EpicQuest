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
# Keep the item's main pieces; thin leftovers (slight differences along the
# head outline) fall away by size.
item = np.isin(lab, 1 + np.where(sizes >= max(300, 0.12 * sizes.max()))[0])
# Keep only pixels that really differ from the face underneath, so gaps in
# an item (the strap opening of a cap) stay see-through instead of copying
# this face's skin.
item = item & (diff > 35)
rgb = im[..., :3].copy()
alpha = np.where(item, 255.0, 0.0)
if kind == "eyes":
    # Lenses: the eyes painted inside them belong to this face only, so the
    # whole lens becomes an even, see-through tint (or fully clear) and the
    # kid's own eyes show through. Glints stay.
    hsv = np.array(Image.fromarray(im[..., :3].astype(np.uint8)).convert("HSV")).astype(float)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    tint = (hue > 160) & (hue < 210) & (sat > 0.25) & (val > 0.3)
    grey = (sat < 0.45) & (val > 0.15) & (val < 0.65) & ~tint  # metal, rubber, dark slate frames
    material = item & ((sat > 0.35) & ~tint | grey)
    material = ndimage.binary_opening(material, iterations=1)
    lab2, n2 = ndimage.label(material)
    sz = ndimage.sum(material, lab2, range(1, n2 + 1))
    material = np.isin(lab2, 1 + np.where(sz >= 0.1 * sz.max())[0])
    frame = material | (item & (val < 0.3) & ndimage.binary_dilation(material, iterations=6))
    lens = ndimage.binary_fill_holes(ndimage.binary_closing(frame, iterations=3)) & ~frame
    # The lens outline: ink right at the inner edge of the frame stays frame.
    glint = lens & (val > 0.85) & (sat < 0.3)
    tinted = lens & tint
    if tinted.sum() > 0.3 * max(1, lens.sum()):
        rgb[lens] = np.median(im[..., :3][tinted], axis=0)
        alpha[lens] = 105
    else:
        alpha[lens] = 0
    rgb[glint] = 255
    alpha[glint] = 220
    alpha[~(frame | lens)] = 0
    item = frame | lens
out = np.dstack([np.where(alpha[..., None] > 0, rgb, 0), alpha]).astype(np.uint8)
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
    # Black with the mask in alpha, so the app can erase it with a dest-out blend.
    mask = np.zeros((*hide.shape, 4), np.uint8)
    mask[..., 3] = np.where(hide, 255, 0)
    Image.fromarray(mask, "RGBA").save(f"{outdir}/hair-hide.png")
    print(f"hair-hide: {int(hide.sum())} px")
