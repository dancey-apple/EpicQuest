# Little kid frame (ages 4–6)

The avatar frame for EpicQuest's youngest players. Everything in [ART-SPEC.md](ART-SPEC.md) applies (style, lighting, layers, transparency, checks), except the measurements, which are on this page. Use [`template-little.png`](template-little.png) for alignment and [`silhouette-little.png`](silhouette-little.png) as the shape to draw over.

## What makes it read as a little kid

- **A big, round head** compared with the body: the face is 380 px wide, against narrow shoulders.
- **Eyes below the middle of the head,** with a big forehead above them. The eye line is at y = 466, a little more than halfway down the face.
- **Full, round cheeks** and a small, soft chin. No cheekbones, no jawline, no defined collarbones.
- **A short, slim neck** and narrow, rounded shoulders.
- **Big eyes, a tiny button nose, a small mouth.**
- **Friendly and bright:** curious and brave, never scary.

## Measurements (1024 × 1024 canvas, centre x = 512)

| Part | Where |
|---|---|
| Face, not counting the ears | x 322–702 (380 wide), top of head y = 200, chin y = 650 |
| Ears | small, just outside the face, around y 438–532 |
| Neck | short and slim, about x 466–558, from under the chin down to about y = 712 |
| Shoulders | narrow and rounded, about x 250–774 at y = 800, running off the bottom edge |
| Headwear and tall hair | y 30–250 |
| Brows | x 392–632, y 392–424 |
| Eyes | x 380–644, y 428–504 (eye line y = 466) |
| Nose | x 494–530, y 530–566 |
| Mouth | x 464–560, y 574–618 |
| Companion | bottom-right box, x 800–1010, y 800–1010 |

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

1. `little/base/round-tone3.png`, reviewed and approved before anything else
2. `round` in tone1–tone6, recoloured from tone3 with identical outlines
3. 6 eyes, 4 brows and 4 mouths, sized for this frame's boxes
4. Then hair, outfits, headwear and companions, in that order
