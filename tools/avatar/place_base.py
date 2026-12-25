"""Scale and place a base on the 1024 frame.

little: face 380 px wide, top of head at y = 200 (the default)
teen:   face 300 px wide, top of head at y = 175

Usage: python place_base.py <cut-out.png> <out.png> [little|teen]
"""
import sys
import numpy as np
from PIL import Image

# face width, top of head, and how far down the head (share) to measure the width, staying above the ears
FRAMES = {"little": (380, 200, 0.35), "teen": (300, 175, 0.28)}
src, dst = sys.argv[1], sys.argv[2]
FACE_W, TOP, SHARE = FRAMES[sys.argv[3] if len(sys.argv) > 3 else "little"]
im = Image.open(src).convert("RGBA")
A = np.array(im)[..., 3] > 128
H, W = A.shape
top = next(y for y in range(H) if A[y].any())
# Face width: the widest row in the upper third of the head, above the ears.
upper = [np.where(A[y])[0] for y in range(top, top + int((H - top) * SHARE))]
face_w = max(xs.max() - xs.min() for xs in upper if len(xs))
s = FACE_W / face_w
sm = im.resize((round(W * s), round(H * s)), Image.LANCZOS)
canvas = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
canvas.alpha_composite(sm, (round(512 - W / 2 * s), round(TOP - top * s)))
canvas.putalpha(canvas.getchannel("A").point(lambda v: 0 if v < 12 else v))
canvas.save(dst)
print(f"scale {s:.3f}, face {face_w}px -> {FACE_W}px")
