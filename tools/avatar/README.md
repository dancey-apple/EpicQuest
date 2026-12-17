# Avatar art tools

Scripts that turn drawings from an image model into parts that stack in the builder. They need Python 3 with Pillow, NumPy and SciPy (`pip install pillow numpy scipy`).

| Script | What it does |
|---|---|
| `remove_painted_background.py in.png out.png` | Removes a painted white or checkerboard "transparent" background that touches the image edges, stopping at the art's black outline. |
| `place_base.py cutout.png out.png` | Scales a little-kid base so the face is 380 px wide and places it on the 1024 frame with the top of the head at y = 200. |
| `lift_features.py placed-face.png outdir/` | Lifts the eyes, brows and mouth off a face drawn on the base (already placed with `place_base.py`). It removes skin, blush and halftone; keeps ink, eye whites, irises, teeth and tongues; sorts each shape into brows, eyes or mouth (eyelid creases stay with the eyes, brows that touch the lids are split off); and drops the drawn face's own outline and chin. Writes `eyes.png`, `brows.png` and `mouth.png`. |
| `make_skin_tones.py base.png outdir/` | Makes `round-tone1.png` … `round-tone6.png`. It recolours only the skin and keeps the ink, the rim lights and the halftone. |

Approved art lives in `art/avatar/<frame>/<layer>/`. Image-model originals are kept in `art/avatar/source/` as lossless WebP.

## Making face parts

For each face ChatGPT draws on the base:

```
python remove_painted_background.py face.png cut.png   # only if it has a painted checkerboard
python place_base.py cut.png placed.png
python lift_features.py placed.png out/
```

Then copy `out/eyes.png`, `out/brows.png` and `out/mouth.png` into `art/avatar/little/<layer>/<name>.png`.
