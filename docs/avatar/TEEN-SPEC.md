# Teen frame (ages 12 and up)

The avatar frame for teens, and for grown-ups until they get their own. Everything in [ART-SPEC.md](ART-SPEC.md) applies (style, lighting, layers, transparency, checks). The measurements are on this page. Use [`template-teen.png`](template-teen.png) and [`silhouette-teen.png`](silhouette-teen.png), both traced from the approved base.

Kid profiles (7–11) keep using the little-kid frame for now.


> **Style v2 (December 2026):** the teen art was redone in style v2 (see ART-SPEC.md). The v1 files are kept in `art/avatar/teen-v1/`. The v2 base keeps the v1 head size, head top (y 175) and skull, but its ears are bigger and lower (to about y 495), the face is longer (chin shadow from about y 585) and the neck and shoulders sit lower. Measured from the first v2 face: brows y 330–372, eyes y 378–405 (x 395–620), nose y 412–482 (x 462–552), mouth y 486–545 (x 450–595), chin shadow from y 585. `lift_features.py` uses these as the `teen2` frame; the table below is v1.

## What makes it read as a teen

- **A smaller head compared with the body:** the face is 300 px wide, against broad shoulders.
- **Eyes around the middle of the head** (eye line y = 388). There's less forehead than on the little kid.
- **A gently defined jaw and chin.** The cheeks are softer than an adult's. There are hints of cheekbones, but nothing harsh.
- **A longer neck and broad shoulders,** with a little of the upper chest showing.
- **Eyes a bit smaller and more almond-shaped** than the little kid's, a straighter nose and a fuller mouth.
- **Cool, confident and friendly:** adventurous rather than edgy. No sneers, nothing revealing, no weapons.

## Measurements (1024 × 1024, centre x = 512)

Measured from the approved master, [`art/avatar/teen/base/oval-tone3.webp`](../../art/avatar/teen/base/oval-tone3.webp). The template is traced from it.

| Part | Where |
|---|---|
| Face, not counting the ears | x 360–659 (300 wide), top of head y = 175, chin y = 548 |
| Ears | just outside the face, around y 375–455 |
| Neck and shoulders | the base ends in a straight line at y = 749; outfits cover from the neck (about y = 600) down to it |
| Headwear and tall hair | y 20–168, sitting on the head at y = 175 |
| Brows | x 388–636, y 336–362 |
| Eyes | x 378–646, y 364–412 (eye line y = 388) |
| Nose | part of the base, x 476–548, y 430–466 |
| Mouth | x 462–562, y 478–518 |

## Files

Every teen part goes under `teen/`, using the same layer folders and names as `little/`:

```
teen/base/oval-tone1.webp … oval-tone6.webp   (soft oval, the master)
teen/base/square-tone1.webp … square-tone6.webp
teen/base/round-tone1.webp … round-tone6.webp
teen/base/heart-tone1.webp … heart-tone6.webp
teen/nose/<straight|wide|pointed|upturned|long>-tone1…6.webp   (button = the base's own nose, no layer)
teen/eyes/…  teen/brows/…  teen/mouth/…
teen/front-hair/<style>-<colour>.webp  teen/back-hair/…  teen/scalp-cut/…
teen/outfit/…  teen/headwear/…  teen/hair-hide/…  teen/face-gear/…
```

The same pipeline as the little-kid frame:
1. A base in one skin tone, recoloured into six.
2. Faces drawn on the base, with the features lifted off.
3. Hair in periwinkle, drawn on a face, then split into front and back layers and recoloured.
4. Outfits and hats drawn on the bald face.
