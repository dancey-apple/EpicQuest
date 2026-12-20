"""Recolour periwinkle hair into natural and neon colours.

Only periwinkle pixels change; the ink outline, strands and rim lights stay.
Shading is kept by scaling each pixel's brightness against the flat colour.

Usage: python hair_colours.py front-hair.png back-hair.png outdir/ <style-name> [auto]
(auto: Midjourney hair, whose periwinkle varies by style)
Writes <outdir>/<style>-<colour>-front.png and ...-back.png for each colour.
"""
import sys
import numpy as np
from PIL import Image

COLOURS = {
    "black": (54, 50, 62), "dark-brown": (84, 54, 37), "brown": (132, 85, 50),
    "blonde": (238, 198, 118), "ginger": (208, 102, 46), "pink": (252, 92, 172),
    "teal": (32, 196, 186), "violet": (152, 86, 232), "orange": (255, 152, 46),
    "periwinkle": (103, 101, 213),
}
REF = np.array([103, 101, 213], float)  # the flat periwinkle ChatGPT draws
lin = lambda c: (np.asarray(c, float) / 255) ** 2.2
unlin = lambda c: np.clip(c, 0, 1) ** (1 / 2.2) * 255
lum = lambda c: (c * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)

front_src, back_src, outdir, style = sys.argv[1:5]
if len(sys.argv) > 5 and sys.argv[5] == "auto":
    # Midjourney's periwinkle varies: use this style's own lit hair colour
    px = []
    for p_ in (front_src, back_src):
        im_ = np.array(Image.open(p_).convert("RGBA")).astype(float)
        hsv_ = np.array(Image.fromarray(im_[..., :3].astype(np.uint8)).convert("HSV")).astype(float)
        m_ = (im_[..., 3] > 0) & (hsv_[..., 0] * 360 / 255 > 205) & (hsv_[..., 0] * 360 / 255 < 285) & (hsv_[..., 1] > 30) & (hsv_[..., 2] > 150)
        px.append(im_[..., :3][m_])
    REF = np.median(np.concatenate(px), 0)
    print("reference periwinkle", REF.astype(int))
WIDE = len(sys.argv) > 5
for part, src in (("front", front_src), ("back", back_src)):
    im = np.array(Image.open(src).convert("RGBA")).astype(float)
    rgb, a = im[..., :3], im[..., 3]
    hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    hair = (a > 0) & (h > 210) & (h < 270) & (s > 0.2) if not WIDE else (a > 0) & (h > 205) & (h < 285) & (s > 0.12)
    for name, colour in COLOURS.items():
        t = lin(colour)
        ratio = lum(lin(rgb)) / lum(lin(REF))
        if WIDE:  # Midjourney shades hair much darker: lift the shadows so colours read
            ratio = np.clip(ratio, 0, None) ** 0.6
        new = unlin(t * ratio)
        out = rgb.copy()
        out[hair] = new[hair]
        Image.fromarray(np.dstack([out, a]).astype(np.uint8), "RGBA").save(f"{outdir}/{style}-{name}-{part}.png", optimize=True)
print(f"{len(COLOURS)} colours written for {style}")
