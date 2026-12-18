# Teen frame (ages 12 and up)

The avatar frame for teens, and for grown-ups until they get their own. Everything in [ART-SPEC.md](ART-SPEC.md) applies (style, lighting, layers, transparency, checks). The measurements are on this page. Use [`template-teen.png`](template-teen.png) and [`silhouette-teen.png`](silhouette-teen.png) as a first guide. As with the little-kid frame, the final measurements are taken from the first approved base, and the template is redrawn from it.

Kid profiles (7–11) keep using the little-kid frame for now.

## What makes it read as a teen

- **A smaller head compared with the body:** the face is 300 px wide, against broad shoulders.
- **Eyes around the middle of the head** (eye line y ≈ 413). There's less forehead than on the little kid.
- **A gently defined jaw and chin.** The cheeks are softer than an adult's. There are hints of cheekbones, but nothing harsh.
- **A longer neck and broad shoulders,** with a little of the upper chest showing.
- **Eyes a bit smaller and more almond-shaped** than the little kid's, a straighter nose and a fuller mouth.
- **Cool, confident and friendly:** adventurous rather than edgy. No sneers, nothing revealing, no weapons.

## Measurements (first draft, 1024 × 1024, centre x = 512)

| Part | Where |
|---|---|
| Face, not counting the ears | x 362–662 (300 wide), top of head y = 175, chin y = 625 |
| Ears | just outside the face, around y 395–485 |
| Neck | about x 456–568, from under the chin to about y = 710 |
| Shoulders | broad, about x 160–864 at y = 790, running off the bottom |
| Headwear and tall hair | y 20–170 |
| Brows | x 392–632, y 352–382 |
| Eyes | x 382–642, y 386–440 |
| Nose | part of the base, x 488–536, y 450–512 |
| Mouth | x 462–562, y 530–576 |

## Files

Every teen part goes under `teen/`, using the same layer folders and names as `little/`:

```
teen/base/round-tone1.webp … round-tone6.webp
teen/eyes/…  teen/brows/…  teen/mouth/…
teen/front-hair/<style>-<colour>.webp  teen/back-hair/…  teen/scalp-cut/…
teen/outfit/…  teen/headwear/…  teen/hair-hide/…  teen/face-gear/…
```

The same pipeline as the little-kid frame:
1. A base in one skin tone, recoloured into six.
2. Faces drawn on the base, with the features lifted off.
3. Hair in periwinkle, drawn on a face, then split into front and back layers and recoloured.
4. Outfits and hats drawn on the bald face.
