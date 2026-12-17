"""Place an image on the frame using the alignment of a reference face.

For images ChatGPT drew on top of an earlier face (like hair), the head is
partly hidden, so its width can't be measured. If the framing matches the
reference (check it overlaps; ChatGPT usually keeps it), use the same scale
and position the reference got from place_base.py.

Usage: python place_like.py reference-cutout.png input-cutout.png out.png
"""
import sys
import numpy as np
from PIL import Image

FACE_W, TOP = 380, 200
ref_src, src, dst = sys.argv[1], sys.argv[2], sys.argv[3]

ref = np.array(Image.open(ref_src).convert("RGBA"))[..., 3] > 128
im = Image.open(src).convert("RGBA")
a = np.array(im)[..., 3] > 128
if ref.shape != a.shape:
    sys.exit("The images aren't the same size, so their framing can't match.")

# Check the framing really matches below the hairline.
low = slice(ref.shape[0] * 55 // 100, None)
iou = (ref[low] & a[low]).sum() / max(1, (ref[low] | a[low]).sum())
if iou < 0.97:
    sys.exit(f"Framing differs from the reference (overlap {iou:.3f}); place it by hand.")

H, W = ref.shape
top = next(y for y in range(H) if ref[y].any())
upper = [np.where(ref[y])[0] for y in range(top, top + int((H - top) * 0.35))]
face_w = max(xs.max() - xs.min() for xs in upper if len(xs))
s = FACE_W / face_w
sm = im.resize((round(W * s), round(H * s)), Image.LANCZOS)
canvas = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
canvas.alpha_composite(sm, (round(512 - W / 2 * s), round(TOP - top * s)))
canvas.putalpha(canvas.getchannel("A").point(lambda v: 0 if v < 12 else v))
canvas.save(dst)
print(f"overlap {iou:.3f}; scale {s:.3f}")
