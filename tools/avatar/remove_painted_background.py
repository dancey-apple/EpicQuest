"""Remove a painted checkerboard/white background connected to the image border."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, dst = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGB")).astype(int)
mx, mn = im.max(-1), im.min(-1)
bgish = (mn > 190) & ((mx - mn) < 18)
lab, _ = ndimage.label(bgish)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
fringe = ndimage.binary_dilation(bg, iterations=2) & (mn > 120) & ((mx - mn) < 24)
bg = bg | fringe
alpha = np.where(bg, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([im.astype(np.uint8), alpha]), "RGBA").save(dst)
