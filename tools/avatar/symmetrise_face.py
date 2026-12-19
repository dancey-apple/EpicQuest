"""Square up a face made for a slightly turned head on the front-facing v2 base.

Each eye is moved on its own so both sit level and mirrored around the nose
(x 512); each brow moves with its eye; the mouth is centred.

Usage: python symmetrise_face.py partsdir/ [eye_dx=70] [eye_y=393]
(partsdir holds eyes.png, brows.png, mouth.png on the 1024 frame; overwritten)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

d = sys.argv[1]
DX = float(sys.argv[2]) if len(sys.argv) > 2 else 70
EY = float(sys.argv[3]) if len(sys.argv) > 3 else 393
CX = 512

def load(n):
    return np.array(Image.open(f"{d}/{n}.png").convert("RGBA"))

def shift(img, dx, dy):
    out = Image.new("RGBA", (1024, 1024))
    out.alpha_composite(Image.fromarray(img), (int(round(dx)), int(round(dy)))) if dx >= 0 and dy >= 0 else None
    if dx < 0 or dy < 0:
        big = Image.new("RGBA", (3072, 3072)); big.alpha_composite(Image.fromarray(img), (1024 + int(round(dx)), 1024 + int(round(dy))))
        out = big.crop((1024, 1024, 2048, 2048))
    return np.array(out)

eyes, brows, mouth = load("eyes"), load("brows"), load("mouth")
new_eyes = np.zeros_like(eyes); new_brows = np.zeros_like(brows)
for side, sel in (("left", slice(0, CX)), ("right", slice(CX, 1024))):
    e = np.zeros_like(eyes); e[:, sel] = eyes[:, sel]
    b = np.zeros_like(brows); b[:, sel] = brows[:, sel]
    m = e[..., 3] > 0
    if not m.any():
        continue
    # the eye's centre: its opening (light pixels) if any, else all of it
    L = e[..., :3].astype(int).mean(-1)
    core = m & (L > 140)
    ys, xs = np.where(core if core.sum() > 30 else m)
    cx, cy = xs.mean(), ys.mean()
    tx = CX - DX if side == "left" else CX + DX
    dx, dy = tx - cx, EY - cy
    new_eyes = np.maximum(new_eyes, shift(e, dx, dy))
    new_brows = np.maximum(new_brows, shift(b, dx, dy))
    print(side, "eye moved", round(dx, 1), round(dy, 1))
ys, xs = np.where(mouth[..., 3] > 0)
mdx = CX - (xs.min() + xs.max()) / 2
new_mouth = shift(mouth, mdx, 0)
print("mouth moved", round(mdx, 1))
for n, img in (("eyes", new_eyes), ("brows", new_brows), ("mouth", new_mouth)):
    Image.fromarray(img).save(f"{d}/{n}.png")
