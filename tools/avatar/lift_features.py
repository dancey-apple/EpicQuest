"""Lift eyes, brows and mouth off a face drawn on the little-kid base.

The face must already be placed on the frame (place_base.py). Skin, skin
shading and halftone dots are removed; ink lines, eye whites, irises, teeth
and tongues are kept. Each kept shape goes to brows, eyes or mouth by where
its middle sits. Writes <outdir>/eyes.png, brows.png and mouth.png.

Usage: python lift_features.py placed-face.png outdir/ [little|teen|teen2]
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

# Where each frame's features sit (see LITTLE-KID-SPEC.md and TEEN-SPEC.md).
FRAMES = {
    "little": dict(BROW_MAX_Y=426, EYE_MAX_Y=500, FACE_X=(356, 668), CX=(374, 650), FACE_TOP=330,
                   WHITE_TOP=430, MOUTH_BOX=(518, 612, 430, 594), NOSE_BOX=(478, 524, 470, 554), MOUTH_W=180),
    "teen": dict(BROW_MAX_Y=374, EYE_MAX_Y=432, FACE_X=(384, 640), CX=(396, 628), FACE_TOP=300,
                 WHITE_TOP=376, MOUTH_BOX=(470, 538, 440, 584), NOSE_BOX=(426, 470, 468, 556), MOUTH_W=150),
    # style v2 teen base (longer face, chin shadow from about y 585)
    "teen2": dict(BROW_MAX_Y=376, EYE_MAX_Y=414, FACE_X=(362, 652), CX=(390, 632), FACE_TOP=318,
                  WHITE_TOP=378, MOUTH_BOX=(486, 545, 450, 595), NOSE_BOX=(412, 482, 462, 552), MOUTH_W=160),
}
F = FRAMES[sys.argv[3] if len(sys.argv) > 3 else "little"]
BROW_MAX_Y, EYE_MAX_Y, FACE_X = F["BROW_MAX_Y"], F["EYE_MAX_Y"], F["FACE_X"]
MOUTH_BOX, NOSE_BOX = F["MOUTH_BOX"], F["NOSE_BOX"]

src, outdir = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]

white = (v > 0.80) & (s < 0.35)                          # eye whites, teeth, highlights
skin = (s > 0.22) & (v >= 0.30) & (h >= 6) & (h < 45) & ~white  # skin, shading, blush
keep = (a > 0) & ~skin

in_face = (yy >= F["FACE_TOP"]) & (yy <= EYE_MAX_Y + 10) & (xx >= FACE_X[0]) & (xx <= FACE_X[1])
y0, y1, x0, x1 = MOUTH_BOX
in_mouth = (yy >= y0) & (yy <= y1) & (xx >= x0) & (xx <= x1)
n0, n1, m0, m1 = NOSE_BOX
in_nose = (yy >= n0) & (yy <= n1) & (xx >= m0) & (xx <= m1)
keep &= (in_face | in_mouth) & ~in_nose

# Drop halftone dots and specks: keep only sizeable connected shapes.
lab, n = ndimage.label(keep)
idx = np.arange(1, n + 1)
sizes = ndimage.sum(keep, lab, idx)
centres = ndimage.center_of_mass(keep, lab, idx)

# The top of each eye's opening (its whites and iris), per side.
whites = white & keep & in_face
eye_open = keep & in_face & (v >= 0.35) & ~((h >= 6) & (h < 45) & (s > 0.22) & ~white)
white_top = {}
for side, cols in (("left", xx < 512), ("right", xx >= 512)):
    ys = np.where((whites & cols).any(1))[0]
    white_top[side] = ys.min() if len(ys) else F["WHITE_TOP"]

parts = {name: np.zeros_like(keep) for name in ("brows", "eyes", "mouth")}
brow_candidates = {"left": [], "right": []}
boxes = ndimage.find_objects(lab)
for i, size, (cy, cx), box in zip(idx, sizes, centres, boxes):
    if size < 40:
        continue
    top, bottom = box[0].start, box[0].stop
    left, right = box[1].start, box[1].stop
    shape = lab == i
    if cy >= y0 - 4:
        # The drawn face's own chin line sits at the bottom of the mouth box.
        if bottom >= y1 - 12 or right - left > F["MOUTH_W"]:
            continue
        parts["mouth"] |= shape
        continue
    if left <= FACE_X[0] + 2 or right >= FACE_X[1] - 2 or cx < F["CX"][0] or cx > F["CX"][1]:
        continue  # a sliver of the face outline, not a feature
    side = "left" if cx < 512 else "right"
    if not (whites & shape).any() and bottom <= white_top[side] + 6:
        brow_candidates[side].append((top, i))
    else:
        parts["eyes"] |= shape

# Above each eye, the highest ink stroke is the brow; any lower ones are
# eyelid creases and belong with the eye.
for side, found in brow_candidates.items():
    for rank, (_, i) in enumerate(sorted(found)):
        parts["brows" if rank == 0 else "eyes"] |= lab == i

# Brows drawn touching the eyelids come out joined to the eye. Only ink
# clearly above that column's eye opening moves to the brow, so eyelids
# and pupils stay with the eye.
LID = 16  # eyelid lines are thinner than this
ink_px = parts["eyes"] & (v < 0.35) & ~white
has_brow = {side: bool((parts["brows"] & cols).any()) for side, cols in (("left", xx < 512), ("right", xx >= 512))}
for x in range(FACE_X[0], FACE_X[1] + 1):
    side = "left" if x < 512 else "right"
    if has_brow[side]:
        continue  # this side already has a separate brow
    col_open = np.where(eye_open[:, x] & parts["eyes"][:, x])[0]
    limit = (col_open.min() if len(col_open) else white_top[side]) - LID
    moved = ink_px[:, x] & (yy[:, x] < min(limit, white_top[side] - 4))
    parts["brows"][:, x] |= moved
    parts["eyes"][:, x] &= ~moved

# Everything inside an eye's outline is eye, even irises close to skin colour.
closed = ndimage.binary_closing(parts["eyes"], iterations=3)
parts["eyes"] = (ndimage.binary_fill_holes(closed) | parts["eyes"]) & (a > 0) & in_face
# Thin, tall slivers are the face's own outline or rim light, not an eye.
lab_e, n_e = ndimage.label(parts["eyes"])
for i, box in enumerate(ndimage.find_objects(lab_e), 1):
    h_, w_ = box[0].stop - box[0].start, box[1].stop - box[1].start
    if w_ < 16 and h_ > 2 * w_:
        parts["eyes"][lab_e == i] = False
# Same for open mouths (tongues, the inside of an "o").
closed = ndimage.binary_closing(parts["mouth"], iterations=2)
parts["mouth"] = (ndimage.binary_fill_holes(closed) | parts["mouth"]) & (a > 0) & in_mouth

for name, m in parts.items():
    # Clear hidden pixels so the file only holds the part (and compresses).
    out = np.dstack([np.where(m[..., None], rgb, 0), np.where(m, 255, 0)]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(f"{outdir}/{name}.png")
    print(f"{name}: {int(m.sum())} px")
