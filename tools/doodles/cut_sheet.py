"""Cut a 4 x 3 sheet of doodle icons into separate files.

Drawings are found by their bright core lines, so wide glows that run into
each other are fine: every glowing pixel goes to the nearest drawing, and a
drawing poking over a cell edge stays whole. Pixels
that are almost transparent are cleared, which also removes the colour
noise ChatGPT leaves in invisible areas. Each icon is trimmed, centred on a
square canvas and saved as a 256 px WebP.

Usage: python cut_sheet.py sheet.png outdir/ name1 name2 ... name12
       python cut_sheet.py --grid 2x1 sheet.png outdir/ name1 name2   (other grid sizes)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

args = sys.argv[1:]
COLS, ROWS, SIZE, PAD = 4, 3, 256, 0.08
SPECK = float(__import__("os").environ.get("SPECK", "0.03"))  # smallest piece kept, as a share of the biggest
if args[0] == "--grid":
    COLS, ROWS = map(int, args[1].lower().split("x"))
    args = args[2:]
src, outdir, names = args[0], args[1], args[2:]
if len(names) != COLS * ROWS:
    sys.exit(f"Give {COLS * ROWS} names, in sheet order.")
im = np.array(Image.open(src).convert("RGBA"))
alpha = im[..., 3].astype(int)
alpha[alpha < 24] = 0
im[..., 3] = alpha
im[alpha == 0, :3] = 0
H, W = alpha.shape
# Find the drawings by their bright, solid core lines (glows can run into
# each other), then give every visible pixel, glow included, to the nearest
# drawing.
core = alpha > 200
lab, n = ndimage.label(core)
idx = np.arange(1, n + 1)
sizes = ndimage.sum(core, lab, idx)
centres = ndimage.center_of_mass(core, lab, idx)
cellmap = np.full((H, W), -1)
yy, xx = np.mgrid[0:H, 0:W]
gridcell = np.minimum(ROWS - 1, yy * ROWS // H) * COLS + np.minimum(COLS - 1, xx * COLS // W)
for i, sz, (cy, cx) in zip(idx, sizes, centres):
    if sz < 30:
        continue
    piece = lab == i
    cells, counts = np.unique(gridcell[piece], return_counts=True)
    share = np.sort(counts)[::-1] / counts.sum()
    if len(cells) > 1 and share[1] > 0.25:
        cellmap[piece] = gridcell[piece]  # two drawings joined: split on the grid
    else:
        cellmap[piece] = cells[counts.argmax()]  # a drawing poking over a cell edge
_, (iy, ix) = ndimage.distance_transform_edt(cellmap < 0, return_indices=True)
owner = cellmap[iy, ix]
lab = np.where(alpha > 0, owner + 1, 0)
cell = np.arange(-1, ROWS * COLS)  # lab value v belongs to cell v - 1
for k, name in enumerate(names):
    mask = lab == k + 1
    # Drop bits of a neighbour's glow: keep only pieces that hold this
    # drawing's own core lines.
    pieces, m = ndimage.label(mask)
    own = np.unique(pieces[mask & core & (cellmap == k)])
    mask = np.isin(pieces, own[own > 0])
    # Tiny far-off specks (a neighbour's spark) go too.
    pieces, m = ndimage.label(mask)
    if m > 1:
        sz = ndimage.sum(mask, pieces, range(1, m + 1))
        mask = np.isin(pieces, 1 + np.where(sz >= SPECK * sz.max())[0])
    # Small pieces lying on the cell's border are a neighbour's bits cut off by the grid.
    r, c = divmod(k, COLS)
    y0, y1, x0, x1 = r * H // ROWS, (r + 1) * H // ROWS, c * W // COLS, (c + 1) * W // COLS
    pieces, m = ndimage.label(mask)
    if m > 1:
        sz = ndimage.sum(mask, pieces, range(1, m + 1))
        for i in range(1, m + 1):
            ys, xs = np.where(pieces == i)
            on_border = ys.min() <= y0 + 2 or ys.max() >= y1 - 3 or xs.min() <= x0 + 2 or xs.max() >= x1 - 3
            if on_border and sz[i - 1] < 0.15 * sz.max():
                mask[pieces == i] = False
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
