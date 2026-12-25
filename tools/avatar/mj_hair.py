"""Cut a periwinkle hairstyle out of a Midjourney edit and fit it to the v2 teen frame.

The face in the edit is ours (redrawn a little), so the picture is fitted by
its eyes. Hair = the periwinkle shapes, their black ink strands and outline,
and the magenta and cyan rim lights along their outside edge.

Split: hair over the head (and ears), above the ears, or over the shoulders
goes in FRONT of the face and outfit; hair beside the face and neck, outside
the head, goes BEHIND (so the ears show over it).

A scalp-cut mask erases any of the bald base's skull that the hair doesn't
cover and the edit shows as background, so no bald edge peeks out.

Usage: python mj_hair.py in.png outdir/
Writes outdir/front.png, back.png, scalp-cut.png (1024 frame) and check.png.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, outdir = sys.argv[1], sys.argv[2]
BASE = "/home/user/EpicQuest/art/avatar/teen/base/oval-tone3.webp"
EYE_L, EYE_R, EYE_Y = 438, 586, 393

im = Image.open(src).convert("RGBA")
A = np.array(im).astype(float)
L = A[..., :3].mean(-1)
sat = A[..., :3].max(-1) - A[..., :3].min(-1)

# --- eyes, for the fit
white = (L > 165) & (sat < 100)
H, W = L.shape
reg = np.zeros_like(white); reg[int(H * .27):int(H * .5), int(W * .25):int(W * .75)] = True
white &= reg
lab, n = ndimage.label(white)
sizes = ndimage.sum(white, lab, range(1, n + 1)); cents = ndimage.center_of_mass(white, lab, range(1, n + 1))
eyes = []
for half in (lambda x: x < W / 2, lambda x: x >= W / 2):
    cand = [(sizes[i], i + 1) for i in range(n) if half(cents[i][1]) and sizes[i] > 150]
    if cand:
        ys, xs = np.where(lab == max(cand)[1]); eyes.append((xs.mean(), ys.mean()))
eyes.sort()
if len(eyes) != 2:
    sys.exit(f"found {len(eyes)} eyes")
s = (EYE_R - EYE_L) / (eyes[1][0] - eyes[0][0])
cx, cy = (eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2
ox, oy = 512 - cx * s, EYE_Y - cy * s
big = im.resize((round(W * s), round(H * s)), Image.LANCZOS)
canvas = Image.new("RGBA", (3072, 3072), (0, 0, 0, 0))
canvas.alpha_composite(big, (round(ox) + 1024, round(oy) + 1024))
F = np.array(canvas.crop((1024, 1024, 2048, 2048))).astype(float)
inside = F[..., 3] > 0  # pixels the edit actually covers
print(f"eyes {[(round(x), round(y)) for x, y in eyes]} scale {s:.3f}; top of picture at frame y {round(oy)}")

rgb = F[..., :3]
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, sv, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
Lf = rgb.mean(-1)
base_a = np.array(Image.open(BASE).convert("RGBA"))[..., 3] > 128
yy = np.arange(1024)[:, None] * np.ones((1, 1024))

bgc = np.median(np.array(im)[5:40, 5:40, :3].reshape(-1, 3), 0)
not_bg = np.abs(rgb - bgc).sum(-1) > 45
# periwinkle, including its deep shadow tone (dark navy) on the shadow side
peri = inside & not_bg & (h > 212) & (h < 282) & (sv > 0.15) & (v > 0.09)
# halftone dots break shaded hair into islands: join them before dropping specks
joined = ndimage.binary_closing(peri, iterations=2)
lab, n = ndimage.label(joined)
if n:
    sz = ndimage.sum(joined, lab, range(1, n + 1)); peri = np.isin(lab, 1 + np.where(sz >= 60)[0])
# below the eyes, only hair that hangs outside the face counts (no periwinkle-ish shadows on the face)
face_core = ndimage.binary_erosion(base_a, iterations=8) & (yy > EYE_Y - 8)
xx = np.arange(1024)[None, :] * np.ones((1024, 1))
brow_zone = (yy > 322) & (yy < 390) & (xx > 370) & (xx < 655)
peri &= ~face_core & ~(brow_zone & ndimage.binary_erosion(base_a, iterations=10))
# deep-shadow hair is near-black: count dark, non-background pixels close to
# the periwinkle, but never on the face below the hairline
dark_hair = inside & not_bg & (Lf < 90) & ~(base_a & ((yy > 385) | brow_zone)) & ndimage.binary_dilation(peri, iterations=25)
body = ndimage.binary_fill_holes(ndimage.binary_closing(peri | dark_hair, iterations=9)) & inside & not_bg | peri
near = ndimage.binary_dilation(body, iterations=7)
ink = near & (Lf < 70)
rim = near & ~body & (sv > 0.35) & (v > 0.45) & (((h > 285) & (h < 340)) | ((h > 165) & (h < 205)))
# the head's own outline and rims sit on the base edge: keep them only where hair covers that edge
edge_band = base_a & ~ndimage.binary_erosion(base_a, iterations=6) | (ndimage.binary_dilation(base_a, iterations=6) & ~base_a)
ink &= ~(edge_band & ~body) | (yy < 300)
rim &= ~(edge_band) | (yy < 300)
# no ink on the face (brows, eyes) below the hairline
ink &= ~face_core | body
hair = body | ink | rim
lab, n = ndimage.label(hair)
if n:
    sz = ndimage.sum(hair, lab, range(1, n + 1)); hair = np.isin(lab, 1 + np.where(sz >= 60)[0])

# Midjourney's face is a little wider at the jaw than our base, which leaves
# gaps between the hair and the face. Fill them, behind the face, with the
# hair's own deep shadow colour (the inside of the hair).
deep = F[..., :3][peri & (v < 0.35)]
shadow_col = np.median(deep, 0) if len(deep) > 50 else np.array([40, 40, 70])
solid = hair | base_a
gap = ndimage.binary_closing(solid, structure=np.ones((3, 3)), iterations=18) & ~solid
gap |= ndimage.binary_fill_holes(solid) & ~solid
gap &= (yy > 330) & (yy < 640) & ndimage.binary_dilation(hair, iterations=20) & ndimage.binary_dilation(base_a, iterations=40)
F[gap, :3] = shadow_col
hair = hair | gap

head = base_a
front = hair & (head | (yy < 380) | (yy > 590))
back = hair & ~front
def save(m, name):
    out = np.zeros((1024, 1024, 4), np.uint8); out[m] = F[m].astype(np.uint8); out[m, 3] = 255
    Image.fromarray(out).save(f"{outdir}/{name}.png")
save(front, "front"); save(back, "back")
Image.fromarray(F.astype(np.uint8)).save(f"{outdir}/aligned.png")

# skull the edit shows as background (not hair, not skin): erase it from the base
bg = inside & (np.abs(rgb - bgc).sum(-1) < 60)
scalp = base_a & (yy < 380) & ~hair & (bg | ~inside)
scalp = ndimage.binary_opening(scalp, iterations=1) & (yy < 330) & ~brow_zone
# only gaps that open onto the outside of the head (not dark brows inside the face)
outline = base_a & ~ndimage.binary_erosion(base_a, iterations=4)
lab, n = ndimage.label(scalp)
keep = np.zeros_like(scalp)
for i in range(1, n + 1):
    comp = lab == i
    if (comp & outline).any():
        keep |= comp
scalp = keep
sc = np.zeros((1024, 1024, 4), np.uint8); sc[scalp, 3] = 255
Image.fromarray(sc).save(f"{outdir}/scalp-cut.png")
print(f"front {int(front.sum())} px, back {int(back.sum())} px, scalp-cut {int(scalp.sum())} px")
