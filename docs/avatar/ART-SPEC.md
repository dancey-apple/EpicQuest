# EpicQuest avatar art spec

How to make avatar parts so they stack into one character in the app's builder. Give this file and [`template.png`](template.png) to whoever (or whatever) makes the art.

## The style

Match the Today banners (`apps/web/public/banners`):
- hand-inked comic linework, consistent line weight
- halftone dot texture in the shadows
- deep shadows lit by neon magic: magenta, cyan and violet, with warm orange and acid-green accents
- a fantasy adventure world crossed with cyberpunk tech, where plants, magic and machines grow together

**Lighting is the same on every part:** a soft key light from the upper left, and a neon rim light from the right.

The characters are heroes kids aged 4 and up will play as:
- friendly, brave, a little mischievous
- no gore, nothing scary or revealing
- tools and staffs rather than realistic weapons

## The frame (most important)

- **Every part is its own file:** a 1024 × 1024 PNG with a transparent background, in sRGB.
- **Head and shoulders, facing the viewer**, centred on x = 512. Every part lines up with [`template.png`](template.png):
  - eye line at y = 430, nose at y = 520, mouth at y = 570, chin at y = 640
  - head about 320 px wide
  - shoulders at y = 760, running off the bottom edge
  - headwear and tall hair between y = 40 and y = 250
  - companions (pets) in the bottom-right box
- **Nothing but the part itself:** no background, no shadow on the ground, no glow spilling past the edges. Glow belongs on the effects layer.
- **The same head shape for every face:** start each face from the same base head, so hair and hats fit everyone.

## Layers, bottom to top

| # | Folder | What it is | Notes |
|---|---|---|---|
| 1 | `back-hair` | Hair that falls behind the head and shoulders | Pairs with a `front-hair` file of the same name |
| 2 | `body` | Neck and shoulders, in skin | One per skin tone |
| 3 | `outfit` | Clothes and armour on the shoulders | Fantasy, cyberpunk, everyday, sporty |
| 4 | `head` | Face shape, ears and skin, with no features | One per skin tone, same tones as `body` |
| 5 | `markings` | Freckles, glowing tattoos, face paint | Optional |
| 6 | `eyes` | Eyes, which set the expression | Keep them on the eye line |
| 7 | `brows` | Eyebrows | |
| 8 | `mouth` | Mouth | Happy, grin, determined, surprised |
| 9 | `front-hair` | Hair in front of the face | Must leave the eyes visible |
| 10 | `headwear` | Hats, hoods, helmets, horns, circlets | Should look right over short hair |
| 11 | `face-gear` | Glasses, visors, masks | |
| 12 | `effects` | Auras, sparks, floating runes | Glow is allowed here |
| 13 | `companion` | A pet or spirit creature | Bottom-right box only |

**Skin tones:** make each `body` and `head` in the same six tones, from very light to very dark, using these file names: `tone1` … `tone6`.

**Colours:** draw hair and outfits in their final colours as separate files, for example `braids-01-pink.png` and `braids-01-black.png`. Neon and glow effects don't recolour well in code, so finished colours look better.

## File names

`<folder>/<part>-<number>[-<colour>].png`, all lowercase, using hyphens:

```
body/tone3.png
head/tone3.png
eyes/bright-01.png
front-hair/braids-01-pink.png
back-hair/braids-01-pink.png
outfit/rune-mage-01.png
headwear/sky-pirate-hat-01.png
companion/neon-cat-01.png
```

## A good first set

- 6 skin tones (`body` and `head` each)
- 6 eyes, 4 brows, 4 mouths
- 8 hairstyles, each in 3–4 colours, front and back
- 6 outfits: rune mage, techno-druid, sky pirate, spirit ranger, street inventor, knight of the neon citadel
- 4 headwear, 3 face gear, 2 effects, 3 companions

That's enough for thousands of combinations. Later outfits, headwear, companions and effects can become shop rewards.

## Tips for AI image tools

- Start from one finished character, then ask for one part at a time on a transparent background, in the same position and framing, and attach `template.png`.
- Check every part against the template, laid over it at 50% opacity. Parts drift, so fix or regenerate any that don't line up.
- Keep one or two finished characters as a style reference and attach them to every request.
- Describe the style, but don't name films, studios, games or artists.

## Rights

Midjourney's paid plans and OpenAI's terms let you use what you generate commercially. Purely AI-generated images generally can't be copyrighted in the US, though, so others could copy them. A human touch-up pass helps, and so does redrawing anything that becomes a mascot.
