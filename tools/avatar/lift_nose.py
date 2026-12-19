"""Lift a nose off a teen base that ChatGPT redrew with the select tool.

The nose layer is a soft-edged patch of skin with the new nose on it, big
enough to cover the master's own (button) nose. ChatGPT's edit shifts the
colours of the whole picture a little, so the patch is colour-matched to the
master first.

Usage: python lift_nose.py master-placed.png nose-placed.png out.png
(both placed on the frame with place_like.py; out is in the master's colours,
ready for make_skin_tones.py with the master's forehead colour)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

master_p, nose_p, out_p = sys.argv[1:4]
m = np.array(Image.open(master_p).convert("RGBA")).astype(float)
a = np.array(Image.open(nose_p).convert("RGBA")).astype(float)
BOX = (slice(350, 490), slice(445, 580))  # around the nose, inside the face

# colour-match: per-channel gain from the skin ring around the nose box
ring = np.zeros(m.shape[:2], bool)
ring[310:530, 400:625] = True
ring[BOX] = False
skin = ring & (m[..., 3] > 250) & (a[..., 3] > 250) & (m[..., :3].mean(-1) > 90)
gain = np.median(m[..., :3][skin], 0) / np.median(a[..., :3][skin], 0)
a[..., :3] = np.clip(a[..., :3] * gain, 0, 255)

diff = np.abs(a[..., :3] - m[..., :3]).sum(-1)
changed = np.zeros(diff.shape, bool)
changed[BOX] = diff[BOX] > 45
master_nose = np.zeros(diff.shape, bool)
NOSE = (slice(418, 472), slice(480, 548))  # the button nose
master_nose[NOSE] = m[..., :3][NOSE].mean(-1) < 120
master_nose = ndimage.binary_dilation(master_nose, iterations=6)
# drop specks of noise, keep the nose
lab, k = ndimage.label(ndimage.binary_closing(changed, iterations=3))
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, k + 1))
keep = np.isin(lab, 1 + np.where(sizes >= 40)[0])
patch = ndimage.binary_fill_holes(ndimage.binary_dilation(keep | master_nose, iterations=10))
alpha = ndimage.gaussian_filter(patch.astype(float), 5)
alpha[~ndimage.binary_dilation(patch, iterations=12)] = 0
out = np.dstack([a[..., :3], alpha * 255]).astype(np.uint8)
Image.fromarray(out, "RGBA").save(out_p)
ys, xs = np.where(alpha > 0.5)
print(f"gain {np.round(gain, 3)}; patch x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}")
