"""Fit a Midjourney v2 teen face onto the frame in one go.

Finds the eye whites and pupils, cuts brows, eyes and mouth from boxes
around them, and moves all three with ONE scale and offset (so they keep
their spacing), pupils onto the frame's eye line. Then run mj_clean.py and
symmetrise_face.py on the output folder.

Usage: python mj_face.py in.png outdir [scale]
  scale defaults to 140 / pupil distance; give it for a wink (one eye shut).
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, outdir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGBA")
A = np.array(im).astype(float)
rgb = A[..., :3]
L = rgb.mean(-1)
sat = rgb.max(-1) - rgb.min(-1)

white = (L > 165) & (sat < 100)
reg = np.zeros(white.shape, bool); reg[280:470, 290:730] = True
white &= reg
lab, n = ndimage.label(white)
sizes = ndimage.sum(white, lab, range(1, n + 1))
cents = ndimage.center_of_mass(white, lab, range(1, n + 1))
eyes = []
for half in (lambda x: x < 505, lambda x: x >= 505):
    cand = [(sizes[i], i + 1) for i in range(n) if half(cents[i][1]) and sizes[i] > 150 and 300 < cents[i][0] < 450 and 330 < cents[i][1] < 690]
    if cand:
        eyes.append(max(cand)[1])
pupils, tops, bottoms = [], [], []
for i in eyes:
    m = ndimage.binary_fill_holes(ndimage.binary_closing(lab == i, iterations=6))
    ys, xs = np.where(m)
    tops.append(ys.min()); bottoms.append(ys.max())
    # the eye's centre (its opening), steadier than the pupil, which may glance sideways
    pupils.append((xs.mean(), ys.mean()))
pupils.sort()
top, bottom = min(tops), max(bottoms)
if len(pupils) == 2:
    dist = pupils[1][0] - pupils[0][0]
    centre = ((pupils[0][0] + pupils[1][0]) / 2, (pupils[0][1] + pupils[1][1]) / 2)
else:  # a wink: mirror the open eye round the face's middle (x 512)
    dist = abs(1024 - 2 * pupils[0][0])
    centre = (512, pupils[0][1])
    bottom = max(bottom, int(pupils[0][1]) + 40)
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 140 / dist
print(f"pupils {[(round(x), round(y)) for x, y in pupils]} scale {scale:.3f} eye rows {top}-{bottom}")

def ref(y0, y1, x0, x1):
    px = rgb[y0:y1, x0:x1].reshape(-1, 3)
    px = px[px.mean(1) > 60]
    return np.median(px, 0)
LIT, SHADE = ref(440, 480, 330, 380), ref(440, 480, 640, 680)

def skinlike(r):
    out = np.zeros(r.shape[:2], bool)
    for s_ in (LIT, SHADE):
        lum = r.sum(-1) / s_.sum()
        d = np.abs(r - s_ * lum[..., None]).sum(-1)
        out |= (d < 45) & (lum > 0.55) & (lum < 1.45)
    return out
skin = skinlike(rgb)

def part(y0, y1, x0, x1, fill):
    reg = np.zeros(L.shape, bool); reg[y0:y1, x0:x1] = True
    keep = reg & ~skin
    lab, n = ndimage.label(keep)
    if n:
        sz = ndimage.sum(keep, lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.where(sz >= 30)[0])
    lab, n = ndimage.label(keep)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if ww < 22 and hh > 2 * ww:
            keep[lab == i] = False  # a sliver of the face outline
    if fill:
        keep = (ndimage.binary_fill_holes(ndimage.binary_closing(keep, iterations=3)) | keep) & reg
    out = np.zeros_like(A); out[keep] = A[keep]
    return Image.fromarray(out.astype(np.uint8))

def place(layer):
    w, h = layer.size
    big = layer.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    ox = round(508 - centre[0] * scale); oy = round(393 - centre[1] * scale)
    c = Image.new("RGBA", (3072, 3072)); c.alpha_composite(big, (ox + 1024, oy + 1024))
    return c.crop((1024, 1024, 2048, 2048))

# Brows often touch the upper lids. Cut brows and eyes as one strip, then
# give each column's ink above its eye opening (less a lid's thickness) to
# the brows.
lid = top - 24
strip = np.array(part(lid - 120, bottom + 22, 290, 735, False)).astype(float)
eyes_m = np.array(part(lid, bottom + 22, 290, 735, True))[..., 3] > 0
sm = strip[..., 3] > 0
light = (sm | eyes_m) & (L > 150)
opening_top = np.full(L.shape[1], -1)
for x in range(L.shape[1]):
    ys = np.where(light[top - 5:bottom + 5, x])[0]
    if len(ys):
        opening_top[x] = top - 5 + ys.min()
cols = np.where(opening_top >= 0)[0]
for x in range(L.shape[1]):
    if opening_top[x] < 0 and len(cols):
        opening_top[x] = opening_top[cols[np.abs(cols - x).argmin()]]
# the lid line is smooth: lift each column's opening to the highest one nearby,
# so a pupil touching the lid (light only below it) stays with the eye
ot = opening_top.astype(float); ot[ot < 0] = 1e9
opening_top = ndimage.minimum_filter1d(ot, size=41).astype(int)
LID = 14
yy = np.arange(L.shape[0])[:, None]
above = yy < (opening_top[None, :] - LID)
brow_m = (sm | eyes_m) & above
eye_m = (sm | eyes_m) & ~above
eye_m = (ndimage.binary_fill_holes(ndimage.binary_closing(eye_m, iterations=3)) | eye_m) & ~above
def layer(m):
    out = np.zeros_like(A); out[m] = A[m]; return Image.fromarray(out.astype(np.uint8))
parts = {
    "brows": layer(brow_m),
    "eyes": layer(eye_m),
    "mouth": part(int(centre[1] + 120), int(centre[1] + 270), 370, 670, True),
}
for name, lay in parts.items():
    out = place(lay); out.save(f"{outdir}/{name}.png"); print(name, out.getbbox())
