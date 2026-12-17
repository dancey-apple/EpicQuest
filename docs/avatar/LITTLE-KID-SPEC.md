# Little kid frame (ages 4–6)

The avatar frame for EpicQuest's youngest players. Everything in [ART-SPEC.md](ART-SPEC.md) applies (style, lighting, layers, transparency, checks), except the measurements, which are on this page. Use [`template-little.png`](template-little.png) for alignment and [`silhouette-little.png`](silhouette-little.png) as the shape to draw over.

## What makes it read as a little kid

- **A big, round head** compared with the body: the face is 380 px wide, against narrow shoulders.
- **Eyes below the middle of the head,** with a big forehead above them. The eye line is at y = 445, a little more than halfway down the head.
- **Full, round cheeks** and a small, soft chin. No cheekbones, no jawline, no defined collarbones.
- **A short, slim neck** and narrow, rounded shoulders.
- **Big eyes, a tiny button nose, a small mouth.**
- **Friendly and bright:** curious and brave, never scary.

## Measurements (1024 × 1024 canvas, centre x = 512)

Measured from the approved master, [`art/avatar/little/base/round-tone3.webp`](../../art/avatar/little/base/round-tone3.webp). The template is traced from it.

| Part | Where |
|---|---|
| Face, not counting the ears | x 317–696 (380 wide), top of head y = 200, chin y = 612 |
| Ears | just outside the face, around y 438–532 |
| Neck and shoulders | the base ends in a straight line at y = 770 (where ChatGPT's images end); outfits cover from the neck (about y = 640) down to it. The builder shows the avatar cropped at y = 768, like a bust. |
| Headwear and tall hair | y 30–190, sitting on the head at y = 200 |
| Brows | x 384–640, y 372–404 |
| Eyes | x 372–652, y 408–482 (eye line y = 445) |
| Nose | part of the base, at x 477–540, y 484–526 |
| Mouth | x 462–562, y 538–590 |
| Companion | bottom-right box, x 800–1010, y 780–980 |

Every outfit must cover the neckline and the shoulders down to y = 770, where the base stops.

## Head shapes

Little kids' faces vary much less than older ones, so keep the shapes subtle. All of them share the exact same skull outline from the top of the head down to the ears, plus the same eye line and feature boxes. They differ only in the cheeks and chin.

- `round`: full cheeks, short chin (the default)
- `oval`: a little longer and narrower through the cheeks
- `heart`: wider at the cheeks, a slightly pointed chin

Start with `round` only. Add the others once the features and a few hairstyles fit it.

## File names

Every part for this frame goes under `little/`. A hat drawn for this frame won't fit older frames, and older frames' parts won't fit this one.

```
little/base/round-tone1.png … round-tone6.png
little/eyes/bright-01.png
little/brows/curious-01.png
little/mouth/grin-01.png
little/front-hair/pigtails-01-pink.png
little/back-hair/pigtails-01-pink.png
little/outfit/rune-mage-01.png
little/headwear/sprout-cap-01.png
little/companion/neon-kitten-01.png
```

## First batch for this frame

1. ✅ `little/base/round-tone1.png` … `round-tone6.png`, done: drawn by ChatGPT, fitted and recoloured with `tools/avatar/`
2. ✅ 6 eyes, 6 brows and 6 mouths, done: six expressions drawn on the base by ChatGPT and lifted off with `tools/avatar/lift_features.py`
3. Hair: drawn on the curious face in one periwinkle colour (see Prompt 4 in [CHATGPT-PROMPTS.md](CHATGPT-PROMPTS.md)). Each style is split into `front-hair` (over the forehead and face) and `back-hair` (behind the head and neck), then recoloured into natural and neon colours.
4. Then outfits, headwear and companions, in that order
