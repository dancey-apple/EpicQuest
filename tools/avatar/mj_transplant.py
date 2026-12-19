"""Lift brows, eyes and mouth off a Midjourney face and fit them to the v2 teen frame.

Midjourney redraws the whole picture, so each part is cut from its own box and
scaled and moved onto the frame: eyes by the pupils, brows above the eyes,
the mouth into the mouth area. Skin is removed by colour (lit and shadow
cheek samples), rim-light colour and outline slivers are dropped.

Usage: python mj_transplant.py in.png outdir LIT_BOX SHADE_BOX "{part: (box, fill, scale, src_anchor, dst_anchor)}"
(boxes are y0,y1,x0,x1 in the Midjourney image)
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

def ref(y0, y1, x0, x1, minL=70):
    px = rgb[y0:y1, x0:x1].reshape(-1, 3)
    px = px[px.mean(1) > minL]
    return np.median(px, 0)

LIT = ref(*map(int, sys.argv[3].split(",")))      # lit cheek box y0,y1,x0,x1
SHADE = ref(*map(int, sys.argv[4].split(",")))    # shadow cheek box
print("lit", LIT.astype(int), "shade", SHADE.astype(int))

def skinlike(r):
    out = np.zeros(r.shape[:2], bool)
    for s in (LIT, SHADE):
        lum = r.sum(-1) / s.sum()
        d = np.abs(r - s * lum[..., None]).sum(-1)
        out |= (d < 45) & (lum > 0.55) & (lum < 1.4)
    return out

hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
neon = (s > 0.35) & (v > 0.5) & (((h > 280) & (h < 345)) | ((h > 160) & (h < 200)))

def part(box, fill):
    y0, y1, x0, x1 = box
    reg = np.zeros(L.shape, bool); reg[y0:y1, x0:x1] = True
    keep = reg & ~skinlike(rgb) & ~neon
    lab, n = ndimage.label(keep)
    sizes = ndimage.sum(keep, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.where(sizes >= 30)[0])
    # drop shapes touching the region's sides (face outline, rims)
    lab, n = ndimage.label(keep)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        hh_, ww_ = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if ww_ < 22 and hh_ > 2 * ww_:
            keep[lab == i] = False  # a sliver of the face outline
    if fill:
        keep = (ndimage.binary_fill_holes(ndimage.binary_closing(keep, iterations=3)) | keep) & reg
    out = np.zeros_like(A); out[keep] = A[keep]
    return Image.fromarray(out.astype(np.uint8))

def place(layer, scale, src_anchor, dst_anchor):
    w, hh = layer.size
    big = layer.resize((round(w * scale), round(hh * scale)), Image.LANCZOS)
    ox = round(dst_anchor[0] - src_anchor[0] * scale)
    oy = round(dst_anchor[1] - src_anchor[1] * scale)
    c = Image.new("RGBA", (1024, 1024))
    c.alpha_composite(big, (0, 0), (max(0, -ox), max(0, -oy))) if False else None
    canvas = Image.new("RGBA", (1024 + 2048, 1024 + 2048))
    canvas.alpha_composite(big, (ox + 1024, oy + 1024))
    return canvas.crop((1024, 1024, 2048, 2048))

cfg = eval(sys.argv[5])  # dict: part -> (box, fill, scale, src_anchor, dst_anchor)
for name, (box, fill, scale, sa, da) in cfg.items():
    lay = place(part(box, fill), scale, sa, da)
    lay.save(f"{outdir}/{name}.png")
    print(name, lay.getbbox())
