# EpicQuest avatar art spec

How to make avatar parts so they stack into one character in the app's builder.

## Frames

Each age group has its own frame: its own proportions, template and measurements. Parts are drawn for one frame and only fit that frame.

| Frame | For | Template | Measurements |
|---|---|---|---|
| `little` | Little players, 4–6 (being built first) | [`template-little.png`](template-little.png) | [LITTLE-KID-SPEC.md](LITTLE-KID-SPEC.md) |
| `teen` | Teens (12+), and grown-ups for now (being built next) | [`template-teen.png`](template-teen.png) | [TEEN-SPEC.md](TEEN-SPEC.md) |
| `standard` | The first experiments; superseded by `teen` | [`template.png`](template.png) | the numbers on this page |

Everything else on this page (style, layers, transparency, naming, checks) applies to every frame. Files go in a folder per frame, for example `little/eyes/bright-01.png`.

## The style

**Style v2 (teens and grown-ups, from December 2026):** 1990s American animated adventure series crossed with modern comic books, as in style refs 10–16 ([`style-refs/`](style-refs), made in Midjourney). The rules, so any image tool can follow them:

- **Line:** bold black ink outlines with varied weight (thick on the outside, thinner inside), few interior lines. Angular, simplified shapes: squared jaws and chins, planes rather than curves.
- **Shadow:** big solid shapes with hard edges, never gradients. One half of the face sits in a flat shadow tone; the deepest shadows (under the brows, under the chin, inside the ears) are solid black. Halftone dots fill the shadow tone, like printed comics.
- **Colour:** flat cel colour, two tones per material (light and shadow). Muted earthy clothes (olive, brown, khaki, rust) against neon lighting.
- **Neon split lighting:** a strong magenta rim on the left side of the face and hair, a cyan rim on the right, drawn as flat hard-edged colour shapes along the edge, not glows. A slight print misregistration (pink and cyan edges peeking out) is welcome.
- **Eyes:** almond shapes with clearly white whites and **small dark irises** (often just a dark dot with a tiny highlight), a heavy black upper lid, a thin lower lid. Never large, glossy or anime eyes.
- **Brows:** bold, blocky black shapes, the strongest feature of the face.
- **Nose and mouth:** a few angular lines; the nose has a shadow plane on one side. No lip colour.
- **Hair:** chunky spiky clumps with solid black shadow shapes and a few ink strands.
- **Clothes:** patched, stitched fantasy-tech gear: hoods, jackets with straps, pins and gadgets. **No skull patches or pins** (Midjourney adds them; ask for stars, doodles or gear icons instead).

**Style v1 (little kids, 4–6):** screen-print (risograph) comics, as in style refs 01–09 and the Today banners. It's softer and rounder on purpose; little kids keep it unless we decide otherwise. Shared with v2: bold black ink, flat colour, halftone, the neon magenta and cyan rims, and the world:
- a fantasy adventure world crossed with cyberpunk: patchwork coats and hoods, goggles, chunky boots
- the magic is **children's drawings come to life**: glowing neon doodles that look drawn by a kid in crayon or marker (cats, dinosaurs, puppies, bunnies, owls, dragons and more), never runes or symbols

**Lighting is the same on every part:** magenta rim on the left, cyan rim on the right; in v1 a soft key light from the upper left, in v2 the split itself does the lighting, with one side of the face in shadow.

**Every part is drawn by the image model in this style.** Don't build parts from code-drawn vector shapes (SVG, canvas or Python drawing): they come out flat and clip-art-like and won't match the painted parts. One character, one style, one line weight.

The characters are heroes kids aged 4 and up will play as:
- friendly, brave, a little mischievous
- no gore, nothing scary or revealing
- tools and staffs rather than realistic weapons

## The frame (most important)

- **Every part is its own file:** a 1024 × 1024 PNG with a transparent background, in sRGB.
- **Head and shoulders, facing the viewer**, centred on x = 512. Every part lines up with [`template.png`](template.png):
  - the face is 320 px wide **not counting the ears** (x 352–672), from the top of the head at y = 230 to the chin at y = 640
  - ears sit just outside the face, around the eye line
  - eye line at y = 430
  - the neck tucks up behind the chin with no line across it, then widens into shoulders at y = 760, running off the bottom edge
- **Features stay inside their boxes on the template:** brows x 395–629 / y 358–398; eyes x 400–624 / y 402–462; nose x 488–536 / y 486–532; mouth x 452–572 / y 548–602. Nothing may stick out past the sides of the face. Markings stay inside the face oval.
  - headwear and tall hair between y = 40 and y = 250
  - companions (pets) in the bottom-right box
- **Nothing but the part itself:** no background, no shadow on the ground, no glow spilling past the edges. Glow belongs on the effects layer.
- **Head shapes share a skull:** every head shape keeps exactly the same outline from the top of the head down to the ears (where hair and hats sit), and the same eye line and feature boxes. Shapes differ only below the ears: jaw, cheeks and chin, such as round, square and heart. That way every hairstyle and hat fits every head. Long hair that hugs the jaw has to clear the widest jaw.
- **Naming head shapes:** `base/<shape>-tone<n>.webp`, for example `base/round-tone3.webp`. Each shape comes in all six tones, drawn from the same master so their outlines match exactly.

## Layers, bottom to top

| # | Folder | What it is | Notes |
|---|---|---|---|
| 1 | `back-hair` | Hair that falls behind the head and shoulders | Pairs with a `front-hair` file of the same name |
| 2 | `base` | Head, ears, nose, neck and shoulders in skin, as **one piece**, with no eyes, brows or mouth | One per skin tone, so there's never a seam at the neck |
| 3 | `outfit` | Clothes and armour on the shoulders | Fantasy, cyberpunk, everyday, sporty. Covers the neckline cleanly |
| 4 | `markings` | Freckles, glowing tattoos, face paint | Optional |
| 5 | `eyes` | Eyes, which set the expression | Keep them on the eye line |
| 6 | `brows` | Eyebrows | |
| 7 | `mouth` | Mouth | Happy, grin, determined, surprised |
| 8 | `front-hair` | Hair in front of the face | Must leave the eyes visible |
| 9 | `headwear` | Hats, hoods, helmets, horns, circlets | Should look right over short hair |
| 10 | `face-gear` | Glasses, visors, masks | |
| 11 | `effects` | Auras, sparks, floating doodles | Glow is allowed here |
| 12 | `companion` | A doodle come to life: a kid-drawn animal or dinosaur in glowing neon line | Bottom-right box only |

**Skin tones:** make `base` in six tones, from very light to very dark, named `tone1` … `tone6`. Make one tone first and get it right; the others are the same drawing with the skin recoloured, so every outline matches exactly.

**Colours:** draw hair and outfits in their final colours as separate files, for example `braids-01-pink.png` and `braids-01-black.png`. Neon and glow effects don't recolour well in code, so finished colours look better.

## File names

`<folder>/<part>-<number>[-<colour>].png`, all lowercase, using hyphens:

```
base/tone3.png
eyes/bright-01.png
front-hair/braids-01-pink.png
back-hair/braids-01-pink.png
outfit/rune-mage-01.png
headwear/sky-pirate-hat-01.png
companion/neon-cat-01.png
```

## A good first set

- 6 skin tones of `base` (add head shapes later, about 3 to start: 3 × 6 = 18 files)
- 6 eyes, 4 brows, 4 mouths
- 8 hairstyles, each in 3–4 colours, front and back
- 6 outfits: rune mage, techno-druid, sky pirate, spirit ranger, street inventor, knight of the neon citadel
- 4 headwear, 3 face gear, 2 effects, 3 companions

That's enough for thousands of combinations. Later outfits, headwear, companions and effects can become shop rewards.

## Check every batch before going further

Stack the parts over `template.png` and look at a whole face in two or three tones:
- Does the neck run into the chin with no line or gap?
- Is the face the right size for the shoulders (320 px wide, not counting the ears)?
- Do the eyes, brows, nose and mouth stay inside their boxes and inside the face?
- Do the base, the features and the effects all look hand-inked in the same style?

## Tips for AI image tools

- Start from one finished character, then ask for one part at a time on a transparent background, in the same position and framing, and attach `template.png`.
- Check every part against the template, laid over it at 50% opacity. Parts drift, so fix or regenerate any that don't line up.
- Keep one or two finished characters as a style reference and attach them to every request.
- Describe the style, but don't name films, studios, games or artists.

## Rights

Midjourney's paid plans and OpenAI's terms let you use what you generate commercially. Purely AI-generated images generally can't be copyrighted in the US, though, so others could copy them. A human touch-up pass helps, and so does redrawing anything that becomes a mascot.
