"""Place an image on the frame using the alignment of a reference face.

For images ChatGPT drew on top of an earlier face (like hair), the head is
partly hidden, so its width can't be measured. If the framing matches the
reference (check it overlaps; ChatGPT usually keeps it), use the same scale
and position the reference got from place_base.py.

Usage: python place_like.py reference-cutout.png input-cutout.png out.png [min-overlap] [little|teen]

min-overlap defaults to 0.97; lower it for items that cover part of the
face (a wide hat brim), after checking the result by eye.
"""
import sys
import numpy as np
from PIL import Image

FRAMES = {"little": (380, 200, 0.35), "teen": (300, 175, 0.28)}
ref_src, src, dst = sys.argv[1], sys.argv[2], sys.argv[3]
min_overlap = float(sys.argv[4]) if len(sys.argv) > 4 else 0.97
FACE_W, TOP, SHARE = FRAMES[sys.argv[5] if len(sys.argv) > 5 else "little"]

ref = np.array(Image.open(ref_src).convert("RGBA"))[..., 3] > 128
im = Image.open(src).convert("RGBA")
a = np.array(im)[..., 3] > 128
if ref.shape != a.shape:
    sys.exit("The images aren't the same size, so their framing can't match.")

# Check the framing really matches on the face band (eyes to chin), which
# neither hair nor clothes change; ignore any periwinkle hair hanging into it.
from scipy import ndimage
hsv = np.array(im.convert("RGB").convert("HSV")).astype(float)
hue, sat = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
hair = ndimage.binary_dilation((hue > 215) & (hue < 265) & (sat > 0.25), iterations=25)
band = np.zeros_like(a)
band[ref.shape[0] * 40 // 100: ref.shape[0] * 65 // 100] = True
band &= ~hair
iou = (ref & a & band).sum() / max(1, ((ref | a) & band).sum())
if iou < min_overlap:
    sys.exit(f"Framing differs from the reference (overlap {iou:.3f}); place it by hand.")

H, W = ref.shape
top = next(y for y in range(H) if ref[y].any())
upper = [np.where(ref[y])[0] for y in range(top, top + int((H - top) * SHARE))]
face_w = max(xs.max() - xs.min() for xs in upper if len(xs))
s = FACE_W / face_w
sm = im.resize((round(W * s), round(H * s)), Image.LANCZOS)
canvas = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
canvas.alpha_composite(sm, (round(512 - W / 2 * s), round(TOP - top * s)))
canvas.putalpha(canvas.getchannel("A").point(lambda v: 0 if v < 12 else v))
canvas.save(dst)
print(f"overlap {iou:.3f}; scale {s:.3f}")
