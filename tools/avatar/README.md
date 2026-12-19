# Avatar art tools

Scripts that turn drawings from an image model into parts that stack in the builder. They need Python 3 with Pillow, NumPy and SciPy (`pip install pillow numpy scipy`).

| Script | What it does |
|---|---|
| `remove_painted_background.py in.png out.png` | Removes a painted white or checkerboard "transparent" background that touches the image edges, stopping at the art's black outline. |
| `place_base.py cutout.png out.png [little\|teen]` | Scales a base onto the 1024 frame: little (face 380 px wide, head top y = 200) or teen (face 300 px, head top y = 175), measuring the face above the ears. |
| `lift_features.py placed-face.png outdir/` | Lifts the eyes, brows and mouth off a face drawn on the base (already placed with `place_base.py`). It removes skin, blush and halftone; keeps ink, eye whites, irises, teeth and tongues; sorts each shape into brows, eyes or mouth (eyelid creases stay with the eyes, brows that touch the lids are split off); and drops the drawn face's own outline and chin. Writes `eyes.png`, `brows.png` and `mouth.png`. |
| `place_like.py reference-cutout.png cutout.png out.png [min-overlap]` | Places an image using a reference face's alignment, for images drawn on top of an earlier face (hair, outfits), where the head can't be measured. It checks the face matches first. |
| `lift_hair.py placed.png master-base.png outdir/` | Lifts periwinkle hair (with its ink and rim lights) off a face and splits it into `front-hair.png` (over the head) and `back-hair.png` (around and behind it). |
| `hair_colours.py front.png back.png outdir/ style` | Recolours periwinkle hair into ten colours (black, dark brown, brown, blonde, ginger, pink, teal, violet, orange, periwinkle), keeping ink, shading and rim lights. |
| `lift_outfit.py placed.png master-base.png outdir/` | Lifts the clothes off a face (everything that isn't skin or the head, so collars and manes beside the head are kept) into `outfit.png`, extended a few rows so no skin shows under them. |
| `recolour.py part.png outdir/ name [hair\|clothes]` | Recolours the periwinkle in one layer into a colour set (12 clothing colours, or the 10 hair colours). |
| `lift_headwear.py placed.png bald-face-placed.png outdir/ [hat\|band\|eyes]` | Lifts a hat, headband or face gear by comparing with the bald face it was drawn on (any colour works). For hats it also writes `hair-hide.png`: the hair to hide while the hat is worn (everything above the brim). For face gear the painted lenses become an even see-through tint, so each kid's own eyes show through. |
| `build_manifest.py` | Lists every part in `art/avatar/little` into `packages/shared/src/avatar-parts.json`, which the builder and the avatar picture route read. **Run it after adding art.** |
| `make_skin_tones.py base.png outdir/ [r,g,b]` | Makes `round-tone1.png` … `round-tone6.png`. It recolours only the skin and keeps the ink, the rim lights and the halftone. |

Approved art lives in `art/avatar/<frame>/<layer>/` as lossless WebP (the tools write PNG; convert when copying in). Image-model originals are kept in `art/avatar/source/` as high-quality WebP, for reference only.

Layer order in the builder, bottom to top: `back-hair`, `base` (with the hairstyle's `scalp-cut` mask erased from it; with a hat on, both hair layers have the hat's `hair-hide` mask erased), `outfit`, `markings`, `eyes`, `brows`, `mouth`, `front-hair`, `headwear`, `face-gear`, `effects`, `companion`.

## Making face parts

For each face ChatGPT draws on the base:

```
python remove_painted_background.py face.png cut.png   # only if it has a painted checkerboard
python place_base.py cut.png placed.png
python lift_features.py placed.png out/ [little|teen]
```

Then convert `out/eyes.png`, `out/brows.png` and `out/mouth.png` to lossless WebP in `art/avatar/little/<layer>/<name>.webp`.

## Making hair

For each hairstyle ChatGPT draws on a face (in periwinkle):

```
python remove_painted_background.py hair.png cut.png      # only if it has a painted checkerboard
python place_like.py <that face's cut.png> cut.png placed.png
python lift_hair.py placed.png ../../art/avatar/little/base/round-tone3.webp out/
python hair_colours.py out/front-hair.png out/back-hair.png colours/ <style>
```

Then convert `colours/<style>-<colour>-front.png` to `art/avatar/little/front-hair/<style>-<colour>.webp`, the `-back` files to `back-hair/`, and `out/scalp-cut.png` to `scalp-cut/<style>.webp`.

## Making outfits

```
python remove_painted_background.py outfit.png cut.png     # if needed
python place_like.py <wink face cut.png> cut.png placed.png
python lift_outfit.py placed.png ../../art/avatar/little/base/round-tone3.webp out/
python recolour.py out/outfit.png colours/ <name> clothes   # periwinkle starters only
```

Convert to lossless WebP in `art/avatar/little/outfit/`.

## How the app uses the art

A built hero is stored in the member's `avatar` field as a recipe string (`r:` plus the chosen parts), defined in `packages/shared/src/avatar.ts`. `/api/avatar/<recipe>` stacks the layers with sharp (erasing the `scalp-cut` and `hair-hide` masks, which are black with the mask in alpha) and returns one WebP; the URL never changes for a recipe, so it's cached forever. The builder is `apps/web/src/components/avatar-builder.tsx`, on the Hero page and on each member's page.

## Teen noses

ChatGPT redraws the nose on the oval base with the select tool. Place it with `place_like.py ... 0.8 teen`, then:

```
python lift_nose.py master-placed.png nose-placed.png layer.png
python make_skin_tones.py layer.png outdir 205,131,92 <name>
```

The layer is a soft patch of skin with the nose on it, colour-matched to the master, so it covers the base's own nose on every face shape.

## Teen faces

Place with `place_base.py in.png placed.png teen`, then check the head against `teen/base/oval-tone3.webp`. If the ears and jaw are off (ChatGPT drew its own head, ears ~0.72 overlap), its face is ~15% smaller: run `rescale_face.py placed.png scaled.png 1.15` first. Then `lift_features.py scaled.png parts/ teen`. Wide open mouths can sit above the mouth box; cut those by hand. Strip skin-coloured pixels from the eye layers (skin left between a squinting lid and its crease shows as a light patch on dark tones).

## Teen v2 faces

```
python place_like.py teen-v2-base-in.png face-in.png placed.png 0.8 teen
python lift_features.py placed.png parts/ teen2
python strip_skin.py placed.png parts/brows.png parts/eyes.png parts/mouth.png
```

`strip_skin.py` removes lit and shadow skin (with halftone dots) that came along with the features, so the base's own skin shows through on every tone.
