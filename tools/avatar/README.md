# Avatar art tools

Scripts that turn drawings from an image model into parts that stack in the builder. They need Python 3 with Pillow, NumPy and SciPy (`pip install pillow numpy scipy`).

| Script | What it does |
|---|---|
| `remove_painted_background.py in.png out.png` | Removes a painted white or checkerboard "transparent" background that touches the image edges, stopping at the art's black outline. |
| `place_base.py cutout.png out.png` | Scales a little-kid base so the face is 380 px wide and places it on the 1024 frame with the top of the head at y = 200. |
| `lift_features.py placed-face.png outdir/` | Lifts the eyes, brows and mouth off a face drawn on the base (already placed with `place_base.py`), removing skin and halftone and keeping ink, eye whites and irises. Writes `eyes.png`, `brows.png` and `mouth.png`. |
| `make_skin_tones.py base.png outdir/` | Makes `round-tone1.png` … `round-tone6.png`. It recolours only the skin and keeps the ink, the rim lights and the halftone. |

Approved art lives in `art/avatar/<frame>/<layer>/`. Image-model originals are kept in `art/avatar/source/`.
