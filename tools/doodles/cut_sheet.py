"""Cut a 4 x 3 sheet of doodle icons into separate files.

Each icon is the set of visible shapes whose middle falls in that grid cell
(so glow or sparkles spilling over a cell edge stay with their icon). Pixels
that are almost transparent are cleared, which also removes the colour
noise ChatGPT leaves in invisible areas. Each icon is trimmed, centred on a
square canvas and saved as a 256 px WebP.

Usage: python cut_sheet.py sheet.png outdir/ name1 name2 ... name12
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, outdir, names = sys.argv[1], sys.argv[2], sys.argv[3:]
COLS, ROWS, SIZE, PAD = 4, 3, 256, 0.08
if len(names) != COLS * ROWS:
    sys.exit(f"Give {COLS * ROWS} names, in sheet order.")
im = np.array(Image.open(src).convert("RGBA"))
alpha = im[..., 3].astype(int)
alpha[alpha < 24] = 0
im[..., 3] = alpha
im[alpha == 0, :3] = 0
H, W = alpha.shape
lab, n = ndimage.label(alpha > 0)
idx = np.arange(1, n + 1)
sizes = ndimage.sum(alpha > 0, lab, idx)
centres = ndimage.center_of_mass(alpha > 0, lab, idx)
cell = np.zeros(n + 1, int) - 1
for i, sz, (cy, cx) in zip(idx, sizes, centres):
    if sz >= 30:
        cell[i] = min(ROWS - 1, int(cy / H * ROWS)) * COLS + min(COLS - 1, int(cx / W * COLS))
for k, name in enumerate(names):
    mask = np.isin(lab, np.where(cell == k)[0])
    ys, xs = np.where(mask)
    if len(ys) == 0:
        print(f"{name}: nothing found")
        continue
    part = im.copy()
    part[~mask] = 0
    crop = Image.fromarray(part[ys.min():ys.max() + 1, xs.min():xs.max() + 1], "RGBA")
    side = int(max(crop.size) * (1 + 2 * PAD))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.alpha_composite(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
    canvas.resize((SIZE, SIZE), Image.LANCZOS).save(f"{outdir}/{name}.webp", "WEBP", quality=90, method=6)
    print(f"{name}: {crop.width}x{crop.height}")
