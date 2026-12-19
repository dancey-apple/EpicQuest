"""Make skin tones 1-6 from one base: recolour skin only, keeping ink, rims and halftone."""
import sys, colorsys
import numpy as np
from PIL import Image
src, outdir = sys.argv[1], sys.argv[2]
TONES = {1: (243, 200, 162), 2: (224, 168, 124), 3: (198, 134, 94), 4: (164, 106, 72), 5: (122, 78, 52), 6: (88, 57, 39)}
REF = np.array([208, 114, 81], float)  # the little-kid base's flat forehead skin
if len(sys.argv) > 3:  # the base's own flat forehead colour, "r,g,b"
    REF = np.array([float(v) for v in sys.argv[3].split(",")])
NAME = sys.argv[4] if len(sys.argv) > 4 else "round"  # file name prefix, e.g. "square"
im = np.array(Image.open(src).convert("RGBA")).astype(float)
rgb, a = im[..., :3], im[..., 3]
mx, mn = rgb.max(-1), rgb.min(-1)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
# hue in degrees
hsv = np.array(Image.fromarray(rgb.astype(np.uint8)).convert("HSV")).astype(float)
hue = hsv[..., 0] * 360 / 255
skin = (a > 0) & (mx > 60) & (sat > 0.15) & ((hue < 50) | (hue > 345))
lin = lambda c: (c / 255) ** 2.2
unlin = lambda c: np.clip(c, 0, 1) ** (1 / 2.2) * 255
for n, t in TONES.items():
    T = lin(np.array(t, float))
    L = lambda c: (c * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    # mostly brightness (keeps the target skin hue), plus a little of the
    # original warm tint so highlights stay warm without going olive
    by_light = T * (L(lin(rgb)) / L(lin(REF)))
    by_ratio = T * (lin(rgb) / lin(REF))
    new = unlin(0.8 * by_light + 0.2 * by_ratio)
    out = rgb.copy()
    out[skin] = new[skin]
    Image.fromarray(np.dstack([out, a]).astype(np.uint8), "RGBA").save(f"{outdir}/{NAME}-tone{n}.png")
print("skin pixels:", int(skin.sum()))
