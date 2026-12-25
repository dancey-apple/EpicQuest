# ChatGPT prompt playbook: little-kid avatar parts

How this works: ChatGPT only draws. Claude cuts the parts out, scales and lines them up with the template, makes the six skin tones, cleans the edges and checks everything. Don't ask ChatGPT for previews, templates, exact pixel positions or recolours.

## Ground rules

- **Start a fresh ChatGPT chat** and paste **Prompt 1** first.
- **Attach only what each prompt lists.** No spec files or templates.
- **Download every result as PNG** and send it to Claude as it is, including ones that look wrong.
- **If a result is bad, say "Start over from scratch"** and paste the same prompt again. Don't ask ChatGPT to fix or edit an image: edits of edits drift and get muddy.
- **If the chat drifts** (the style changes, it starts drawing templates, or the quality drops), start a fresh chat and paste Prompt 1 again.

Style references are in [`style-refs/`](style-refs).

---

## Prompt 1: the style (send first, with style-refs 01, 02, 04, 05, 07, 08 and 09 attached)

> I'm making avatar art for EpicQuest, a chore app for kids aged 4 and up. Kids build their own little hero from stacked parts. You'll draw the parts; I'll handle placement, layering and recolouring, so you never need to draw templates, guides, previews or labels.
>
> Attached are style references. Every part you draw must match their look:
> - screen-print / risograph comic style: bold black ink outlines, flat colour shapes, halftone dot shading, no soft airbrushed gradients
> - a limited neon palette: fluorescent pink, teal-green, violet and cyan, with warm orange and acid-green accents, used as flat spot colours
> - light comes from the upper left; shadows are flat halftone shapes, not blurred
> - a fantasy-adventure world crossed with cyberpunk: patchwork coats and hoods, goggles, chunky boots
> - the magic is CHILDREN'S DRAWINGS COME TO LIFE: glowing neon line doodles that look drawn by a kid with crayon or marker (wobbly lines, simple shapes, big eyes), like the glowing cats in the references, but every kind of animal: cats, dinosaurs, puppies, bunnies, owls, dragons, fish, monkeys. Never runes or symbols.
>
> The heroes are LITTLE KIDS, about 5 years old, like references 07 and 08: a big round head, full cheeks, a small soft chin, big friendly eyes, a tiny button nose, short neck, narrow round shoulders. Brave, curious and a bit mischievous, never scary. No skulls, no weapons, no rude gestures, nothing revealing, no menacing faceless figures.
>
> Technical rules for everything you make:
> - transparent background (PNG), nothing behind the art: no paper, no floor, no shadow on the ground, no glow spilling outside the parts
> - front view, facing the viewer, unless I say otherwise
> - never add text, labels, guide lines or frames
>
> Reply with a short summary of the style in your own words. Don't draw anything yet.

---

## Prompt 2: the base (attach style-refs 07, 08 and 05)

> Draw the BASE for a little-kid hero: head, ears, button nose, neck and shoulders as one piece, in medium-tan skin. Front view, centred. Framing: the head takes up only the top 55–60% of the image, with a little space above it; below the chin show a short neck, then the shoulders and upper chest, running off the bottom edge.
>
> Bald (no hair), and NO eyes, NO eyebrows, NO mouth: the face is smooth skin with just the small nose, because eyes, brows and mouths are separate parts. Leave room for them: the eyes will go just below the halfway line of the head, so put the nose about two-thirds of the way down from the top of the head, with space for a mouth between the nose and the chin. Big round head, full cheeks, small soft chin, small ears, short slim neck, narrow rounded shoulders, no collarbones, no jawline.
>
> Shade it in the screen-print style: bold black outline, skin in two or three flat tones with halftone dots in the shadows, light from the upper left, and a thin flat cyan rim on the right edge and a thin flat magenta rim on the left edge (both thin and equal, no glow). Transparent background. Square image.

Send Claude the PNG. Claude makes the six tones and the template fit, then tells you to go on.

✅ **Done.** The approved base is [`art/avatar/little/base/round-tone3.webp`](../../art/avatar/little/base/round-tone3.webp). Attach it wherever a prompt below says "the approved base".

---

## Prompt 3: faces (attach the approved base and style-refs 07 and 08)

Eyes, brows and mouths are drawn **on the approved base as a whole face**, one expression per image. Image models draw much better features in context; drawn on their own they turn into cartoon stickers. Claude lifts the eyes, brows and mouth off each face and turns them into mix-and-match parts.

> Take the attached base and keep it exactly as it is: same head, skin, nose, ears, lighting, framing, and a transparent background. Draw ONE face on it: eyes, eyebrows and a mouth, for this expression: **happy and curious, with a small smile**.
>
> Draw the features the way the faces in references 07 and 08 are drawn: part of the face, in bold black ink, not stickers. Eyes medium-sized for a little kid (big and friendly, but not huge cartoon eyes), slightly almond-shaped, with a heavy black upper eyelid line, flat iris colour with halftone shading and one small white highlight dot. Short, simple eyebrows as bold ink strokes. A small, simple mouth. No white outline around the eyes, no glow, no glossy anime shine or sparkles, no eyelash flicks. Keep the head bald. Transparent background, square image.

Then, in the same chat, one at a time (attach the base again each time):

> Same again on a fresh copy of the base, for this expression: **big excited grin, eyes wide**. Iris colour: violet.

> Same again: **determined, brows angled in, mouth set**. Iris colour: amber.

> Same again: **sleepy and calm, eyelids half closed, gentle smile**. Iris colour: green.

> Same again: **surprised, eyes round, small "o" mouth, brows raised**. Iris colour: brown.

> Same again: **cheeky wink (left eye closed), lopsided grin**. Iris colour: teal.

Send Claude each image as it comes. Each face gives one set of eyes, brows and a mouth, which kids can mix freely.

## Prompt 4: hair (attach the curious face and style-refs 07, 08 and 09)

Hair is drawn **on the curious face** (`art/avatar/source/little-face-curious-chatgpt.webp`, or the PNG you got from ChatGPT), one hairstyle per image, **always in the same periwinkle colour**. Claude then:
- cuts the hair out and splits it into a front layer (over the forehead and face) and a back layer (behind the head and neck)
- recolours every style into natural colours (black, dark brown, brown, blonde, ginger) and neon ones (pink, teal, violet, orange)

So you only ask for each style once.

**First message:**

> Take the attached little-kid face and keep it EXACTLY as it is: same head, skin, ears, eyes, eyebrows, nose, mouth, neck, shoulders, lighting and framing, and a transparent background. Only add HAIR to it, in this style: **short, messy, spiky crop**.
>
> Rules for the hair:
> - Colour: draw ALL of the hair in one flat colour, medium periwinkle blue-violet (about #7B7FE0), with darker periwinkle halftone shading, bold black ink outlines and strands, and the same thin magenta rim on the left and thin cyan rim on the right as the head. No other hair colours, no highlights in other colours.
> - It must cover the whole top of the bald head: no skin showing through at the crown or the hairline.
> - Keep the eyes and eyebrows fully visible: any bangs or fringe stop above the eyebrows.
> - Ears can be partly covered by the hair, but don't move them.
> - Hair only: no hats, headbands, clips, bows, beads or other accessories.
> - Little-kid hair: soft, chunky shapes, in the screen-print style of the references (bold ink, flat colour, halftone), not realistic and not anime.
> - Leave the space around the head transparent, and keep the whole hairstyle inside the image.

**Then, one at a time** (attach the same curious face again each time, not the last result):

> Same again on a fresh copy of the face, with this hairstyle: **short, round, curly puff (an afro)**. Same periwinkle colour and rules.

> Same again: **two round space buns on top of the head, the rest pulled back neatly**. Same periwinkle colour and rules.

> Same again: **chin-length bob with straight bangs above the eyebrows**. Same periwinkle colour and rules.

> Same again: **short twists (mini locs), chunky and bouncy**. Same periwinkle colour and rules.

> Same again: **two pigtails sticking out at the sides**. Same periwinkle colour and rules.

> Same again: **long wavy hair falling over the shoulders, parted in the middle**. Same periwinkle colour and rules.

> Same again: **side-swept short hair with a little cowlick at the crown**. Same periwinkle colour and rules.

> Same again: **faux hawk: a short spiky ridge down the middle, shorter sides**. Same periwinkle colour and rules.

> Same again: **spiky front: short hair with the front pushed up into spikes**. Same periwinkle colour and rules.

> Same again: **high and tight: a short flat top with very short shaved sides**. Draw the shaved parts as periwinkle stubble (fine periwinkle halftone dots), NOT as skin. Same periwinkle colour and rules.

> Same again: **buzz cut: very short all over**. Draw it as periwinkle stubble (fine periwinkle halftone dots) covering the whole top of the head, NOT as skin. Same periwinkle colour and rules.

> Same again: **curly top with faded sides: a chunky curly top, sides fading short**. Draw the faded sides as periwinkle stubble, NOT as skin. Same periwinkle colour and rules.

> Same again: **mop top: a rounded bowl-shaped cut with a fringe above the eyebrows**. Same periwinkle colour and rules.

> Same again: **cornrows: neat rows braided straight back**. Same periwinkle colour and rules.

> Same again: **shaggy surfer cut: medium length, messy, over the ears**. Same periwinkle colour and rules.

Other cuts to consider later: crew cut, side part with short sides, mullet, top knot. Styles aren't labelled by gender in the app; any kid can pick any style.

**Short cuts and fades:** shaved or faded areas must be drawn as periwinkle stubble, not skin. Anything skin-coloured is treated as head and won't recolour.

Send Claude each image as it comes.

## Prompt 5: outfits (attach the bald wink face and style-refs 01, 02, 07 and 08)

Outfits are drawn **on the bald wink face** (the same face the hairstyles were drawn on), one outfit per image, so they line up exactly. Draw them on the bald face, not a hairstyle, so nothing is hidden under hair; long hair is layered over the outfit later. Claude lifts the clothes off.

Two **starter** outfits are drawn in periwinkle so Claude can recolour them into lots of colours; the **themed** outfits are drawn in their finished colours.

**First message:**

> Take the attached little-kid face and keep it EXACTLY as it is: same head, face, ears, neck, lighting, framing and a transparent background, still bald. Only add CLOTHES to the shoulders and upper chest: **a plain crew-neck T-shirt**.
>
> Rules for the clothes:
> - Colour: draw the whole T-shirt in one flat periwinkle blue-violet (about #7B7FE0), with darker periwinkle halftone shading, bold black ink outlines and folds, and the same thin magenta rim on the left and thin cyan rim on the right as the body.
> - The collar sits at the base of the neck: the neck and face stay uncovered.
> - Cover the shoulders and chest all the way to the bottom edge of the image and out to the sides of the shoulders. No bare skin below the collar.
> - Shoulders and chest only: don't add arms, hands, a hood pulled up, hats, scarves over the mouth, or anything on the face or head.
> - Little-kid clothes in the screen-print style of the references: bold ink, flat colour, halftone, soft chunky shapes.
> - Leave the space around the figure transparent.

**Then, one at a time** (attach the same bald wink face again each time, not the last result):

> Same again on a fresh copy of the face, with this outfit: **a cosy zip-up hoodie, hood down behind the neck**. Same periwinkle colour and rules.

For the themed outfits, use real colours instead of periwinkle:

> Same again on a fresh copy of the face, with this outfit: **a patchwork adventurer coat, teal-green with colourful patches and a big collar**. Use finished colours instead of periwinkle: teal, green, violet, pink, blue, yellow, black and grey. Don't use orange, tan, beige, peach, brown or any skin-like colour on the clothes. Same other rules.

> Same again, finished colours, same colour rules: **a doodle-mage cloak: deep violet with a high collar, covered in small glowing neon doodles of animals drawn like a child's drawing**.

> Same again, finished colours, same colour rules: **a sky-pirate coat: navy blue with gold-yellow buttons and aviator goggles hanging around the neck**.

> Same again, finished colours, same colour rules: **a techno-druid vest: green with glowing leaf patches, over a long-sleeved teal shirt**.

> Same again, finished colours, same colour rules: **a dinosaur hoodie: bright green, hood down behind the neck with soft spikes along it**.

> Same again, finished colours, same colour rules: **a space-explorer suit: white and pink with a chunky round collar and little patches**.

> Same again, finished colours, same colour rules: **a unicorn hoodie: white with a rainbow mane of pink, violet, teal and yellow running down the hood, hood down behind the neck with a little gold-yellow horn on it, and a few small glowing stars**.

Send Claude each image as it comes.

## Prompt 6: hats, headbands and face gear (attach the bald wink face and style-refs 01, 04, 07 and 08)

Drawn **on the bald wink face**, one item per image, like hair and outfits. Claude finds each item by comparing with the bald face, lines it up and, for hats, works out which hair to hide underneath (hair above the brim is hidden, hair below it shows). Headbands, circlets and forehead goggles don't hide any hair.

- **Headwear** sits on the head: hats, headbands, goggles pushed up on the forehead.
- **Face gear** sits over the eyes: glasses, goggles worn over the eyes, visors.

**First message:**

> Take the attached little-kid face and keep it EXACTLY as it is: same head, face, eyes, ears, neck, shoulders, lighting, framing and a transparent background, still bald and with no clothes. Only add ONE item on the head: **a knitted beanie with a pom-pom**.
>
> Rules for the item:
> - Colour: draw the whole beanie, pom-pom included, in one flat periwinkle blue-violet (about #7B7FE0), with darker periwinkle halftone shading, bold black ink outlines and knit lines, and the same thin magenta rim on the left and thin cyan rim on the right as the head.
> - Size it as if it's worn over medium-thick hair: slightly roomy and sitting a little above the bald scalp, not skin-tight.
> - Keep the eyes and eyebrows fully visible: the brim stays above the eyebrows.
> - Don't add hair, clothes or anything else.
> - Little-kid style, in the screen-print look of the references: bold ink, flat colour, halftone, soft chunky shapes.
> - Leave the space around the head transparent and keep the whole item inside the image.

**Then, one at a time** (attach the same bald wink face each time, not the last result), in finished colours. Don't use orange, tan, beige, peach, brown or any skin-like colour on the item:

> Same again on a fresh copy of the face, with this item: **a pointy wizard hat, violet with a band of little stars and goggles around it**. Use finished colours instead of periwinkle. Same other rules.

> Same again, finished colours: **a unicorn-horn headband: a gold-yellow spiral horn with two little white ears and a few flowers**. It sits on top of the head like a headband.

> Same again, finished colours: **aviator goggles pushed up on the forehead, with a dark grey strap and blue lenses**. They sit above the eyebrows, not over the eyes.

> Same again, finished colours: **a glowing circlet: a thin gold-yellow band around the forehead with a small glowing teal gem**.

> Same again, finished colours: **a baseball cap worn backwards, teal with a pink button on top**.

> Same again, finished colours: **a pirate hat: navy tricorn with a gold-yellow trim and a small white star emblem**.

> Same again, finished colours: **a flower crown of pink, violet, yellow and white flowers with green leaves**.

> Same again, finished colours: **a dinosaur-spike headband: soft green spikes standing up along a green band**.

> Same again, finished colours: **a sprout cap: a round green cap with a little leaf sprout growing out of the top**.

**Face gear** (same rules, same bald wink face, these go OVER the eyes, and the eyes should still show through clear lenses):

> Same again, finished colours, but this item is worn over the eyes: **round glasses with thick violet frames and clear lenses**. Draw the eyes underneath exactly as they are, visible through the lenses.

> Same again, worn over the eyes: **star-shaped sunglasses with pink frames and tinted blue lenses** (the eyes faintly visible through them).

> Same again, worn over the eyes: **adventure goggles with a dark grey strap and clear cyan-tinted lenses** (the eyes visible through them).

Send Claude each image as it comes.

## Prompt 7: doodle companions (attach style-refs 01, 04 and 09)

Companions stand on their own, so a sheet works here.

> Draw a SHEET of 8 doodle companions in a 4 × 2 grid with plenty of space between them: a kitten, a T-rex, a stegosaurus, a puppy, a unicorn, a bunny, a baby dragon and an octopus. Each one looks like a little kid's drawing come to life: glowing neon marker or crayon lines, wobbly and simple, big round eyes, cute and friendly, one bright neon colour each (pink, cyan, green, orange, violet, yellow), facing the viewer. Line art only, with a soft glow along the lines. No text or labels. Transparent background.

## Teen avatars, style v2 (start a fresh ChatGPT chat)

The first teen set (below, under "Teen avatars, style v1") drifted towards anime. Style v2 replaces it: see "The style" in [ART-SPEC.md](ART-SPEC.md) and style refs 10–16. The frame stays the same (head size, eye line and shoulders from `template-teen.png`), so the builder and tools don't change; only the drawing style does. Then jaws, noses, faces, hair and outfits are redone in v2 with the same select-tool steps as v1.

**V2-1: base** ✅ Done: `art/avatar/teen/base/oval-tone1…6.webp`; for select-tool edits upload `art/avatar/source/teen-v2-base-for-chatgpt.webp`. (Attach style refs 10, 12, 13 and 16, plus `art/avatar/source/teen-base-for-chatgpt.webp` for the size and pose, and `template-teen.png`):

> Draw a new teen base for an avatar builder in the exact style of the attached style references (refs 10, 12, 13 and 16): 1990s American animated adventure series crossed with modern comic books.
>
> Pose and size: copy the attached teen base exactly: the same head size and position, the same ear positions, neck and shoulders, straight front-facing, looking at the viewer, head level, the figure filling the image the same way, shoulders running off the bottom edge. Use the template's lines for the eye line, chin and shoulders.
>
> The character: a bald teenager, gender-neutral, no hair, no eyebrows, no eyes and no mouth (the face is blank: those are added later as separate layers), but WITH the nose and ears. No clothes: bare neck and shoulders.
>
> Style rules:
> - Bold black ink outline with varied line weight, few interior lines, slightly angular planes: a gently squared jaw and chin, not round and soft.
> - Medium warm brown skin in two flat tones: light, and a flat shadow tone filled with halftone dots. The right half of the face, the underside of the jaw and the neck under the chin are in shadow. The deepest shadows (inside the ears, under the chin) are solid black shapes.
> - A strong magenta rim light on the left edge of the head, ear, neck and shoulder, and a cyan rim light on the right edge, as flat hard-edged colour shapes, not glows.
> - The nose: a few angular ink lines, with a shadow plane on its right side.
> - No gradients, no airbrush, no painterly texture, not anime, not realistic.
> - Transparent background, square image.

**V2-5 hair, in Midjourney's editor.** ✅ 11 done: Dutch braids, curly mid-length, textured crop, locs, box braids, high ponytail, long straight, wolf cut, undercut, curtains, curly top. Still to do: messy bun and big afro (they get cut off at the top: see the tall-styles note), plus buzz cut, high top fade and pixie cut. Claude cuts them with `mj_hair.py` and recolours with `hair_colours.py ... auto`. One hairstyle per edit, always in **periwinkle**, so Claude can recolour it into all ten colours and split it into front and back layers.

1. Upload `art/avatar/source/teen-v2-face-for-midjourney-hair.png` (the v2 base with the confident face, in the in-app frame, with room above the head for tall styles).
2. Erase where the hair goes, never the eyes, brows, nose or mouth:
   - **short and medium styles:** from just above the eyebrows, over the whole top of the head, plus a margin around it about a third of the head's width; leave the ears;
   - **long styles** (long straight, box braids, locs, curly mid-length, wolf cut): the same, plus down both sides of the head and neck to the shoulders, ears included.
3. Prompt (keep your v2 style references):

> bald teen with a **[hairstyle]** hairstyle, the hair all in one flat colour: light periwinkle blue-violet, with darker periwinkle hard-edged shadow shapes, halftone dots in the shadows and bold black ink strands, magenta rim light on the left of the hair and cyan rim light on the right, front-facing, head perfectly straight and level, symmetrical, same face, no hat, no headband, no accessories, plain dark background, 1990s American animated adventure series crossed with comic books

4. Pick results where all the hair is periwinkle (no black or brown strands), the face is unchanged, and the hairline sits above the eyebrows. If periwinkle won't stick, any single bright colour that isn't black, brown, skin, pink or cyan works (teal-blue, lime): say which when you send it.

**Tall styles (bun, afro, high top):** Midjourney zooms in on the head, so the top gets cut off. Before submitting, use the editor's zoom-out or canvas resize to add empty space above the head, and add "the whole hairstyle visible, room above the head" to the prompt.

Styles, one per edit: textured crop · curtains (middle part, ear length) · undercut swept to one side (very short sides as periwinkle stubble) · high top fade (sides as stubble) · buzz cut (stubble all over) · wolf cut · long straight with a middle part · high ponytail · messy bun · box braids · locs · big rounded afro · pixie cut · curly shoulder length · two Dutch braids.

**V2-4 faces, in Midjourney (replaces ChatGPT for faces):** ✅ All six: confident, big laugh, focused, relaxed, surprised, wink. Midjourney's editor: upload `art/avatar/source/teen-v2-base-for-midjourney.png`, erase the brows, eyes and mouth area, use the working v2 style prompt with the expression swapped in plus "bald, front-facing, looking straight at the viewer, head perfectly straight and level, facing the camera, symmetrical face, both eyes the same size", keep the style references. Pick results with evenly lit eye whites. Claude fits them with `mj_face.py`, `mj_clean.py` and `symmetrise_face.py`.

**V2-4 faces:** ✅ confident (teal). The rest on a fresh upload of `teen-v2-base-for-chatgpt.webp` each time, select tool over brows, eyes and mouth, refs 10, 12 and 13, the confident prompt with only the expression and iris colour changed. Also attach `art/avatar/source/teen-v2-face-confident-chatgpt.webp` ("draw the eyes and brows exactly like this face") and one Midjourney image showing the same expression in style v2 (refs 10–16 are all neutral or scowling, so for other expressions ChatGPT falls back to anime). Describe irises as a tiny solid dark dot with a thin coloured ring.

Send it to Claude before going further. Claude checks it against the frame and makes the six skin tones; then V2-2 (jaws), V2-3 (noses) and V2-4 (faces) follow T2b, T2c and T3 below, using `teen-v2-base-for-chatgpt.webp` and refs 10–16 instead.

## Teen avatars, style v1 (superseded) (start a fresh ChatGPT chat)

The same steps as the little kid, with an older character. Start a **new** chat so the little-kid look doesn't carry over.

**T1: style** (attach style-refs 01, 02, 04, 05, 08 and 09):

> I'm making avatar art for EpicQuest, a chore and quest app for kids and teens. Users build their own hero from stacked parts. You'll draw the parts; I'll handle placement, layering and recolouring, so you never need to draw templates, guides, previews or labels.
>
> Attached are style references. Every part you draw must match their look:
> - screen-print / risograph comic style: bold black ink outlines, flat colour shapes, halftone dot shading, no soft airbrushed gradients
> - a limited neon palette: fluorescent pink, teal-green, violet and cyan, with warm orange and acid-green accents, used as flat spot colours
> - light from the upper left; flat halftone shadows; a thin magenta rim light on the left edge and a thin cyan rim light on the right edge
> - a fantasy-adventure world crossed with cyberpunk, where the magic is children's drawings come to life: glowing neon doodles of animals and dinosaurs
>
> This set of heroes are TEENS, about 14 years old: a head smaller in proportion than a child's, eyes around the middle of the head, a gently defined jaw and chin, a longer neck and broad shoulders. Cool, confident and friendly: adventurous, not edgy. No skulls, no weapons, no rude gestures, nothing revealing, no sneers.
>
> Technical rules for everything you make: transparent background (PNG) with nothing behind the art; front view, facing the viewer; never add text, labels, guide lines or frames.
>
> Reply with a short summary of the style in your own words. Don't draw anything yet.

**T2: base** (attach style-refs 05 and 08, and the little-kid base `art/avatar/little/base/round-tone3.webp` for the exact skin, ink and lighting):

> Draw the BASE for a teen hero: head, ears, nose, neck and shoulders as one piece, in medium-tan skin matching the attached little-kid base exactly (same skin colour, ink weight, halftone and rim lights), but with teen proportions. Front view, centred. Framing: the top of the head is a little below the top edge, the head takes up roughly the top 45% of the image, then a longer neck, then broad shoulders and the upper chest running off the bottom edge.
>
> Bald, and NO eyes, NO eyebrows, NO mouth: the face is smooth skin with just the nose, because eyes, brows and mouths are separate parts. The eyes will go around the middle of the head, so put the nose about two-thirds of the way down the head, leaving room for a mouth above the chin. Gently defined jaw and chin, soft cheeks, no harsh cheekbones, no collarbones drawn in strong lines.
>
> Transparent background. Square image.

Send Claude the PNG. Claude fits it to the teen frame, makes the six tones and redraws the template from it.

✅ **Done.** The approved teen base is [`art/avatar/teen/base/oval-tone3.webp`](../../art/avatar/teen/base/oval-tone3.webp). Attach it wherever a teen prompt says "the approved teen base".

**T2b: face shapes** ✅ Done: oval (the master), square, round and heart, in `art/avatar/teen/base/`. Use ChatGPT's **select tool** for any new shape: open the oval base in the editor, brush over the lower face only (below the ears down to the chin, plus the top of the neck), and describe the new jaw. Asking it to "keep the skull identical" without the select tool moves the ears and temples.

**T2c: noses** ✅ Done: button (the base's own), straight, wide, pointed, upturned and long, in `art/avatar/teen/nose/`, cut out with `tools/avatar/lift_nose.py`. For more (select tool on the oval base, one per image). Brush a generous patch around the nose only, from the bottom of the eye line to just above the mouth, nowhere near the cheek edges. The current nose counts as **button**. Then, each on a fresh copy of the oval base:

> Redraw only the selected area with a **straight** nose: a slightly longer, narrow bridge with a small rounded tip and small nostrils. Same ink line weight as the current nose, same skin colour and halftone shading, lit from the upper left. Nothing else changes. Transparent background.

Then the same message with the nose swapped for:
- **wide**: a broad, soft nose with a wide rounded tip and fuller nostrils
- **pointed**: a narrow nose with a gently pointed tip
- **upturned**: a short nose with a small tip that tilts up

**T3: faces** (on the approved teen base, one per image). ✅ Done: confident (teal), big laugh (violet), focused (amber), relaxed (green), surprised (brown), wink (violet), plus a cheeky-grin mouth. Use the **select tool**: upload `art/avatar/source/teen-base-for-chatgpt.webp` (ChatGPT's own framing, where the figure fills the picture; never the small in-app `teen/base/` files, which make ChatGPT redraw the head smaller) and open it in ChatGPT's editor and brush over the brows, eyes and mouth area only (from just above where the brows go down to just below the mouth, cheek to cheek, not the ears, jaw or outline). Without the select tool ChatGPT redraws the whole head at a different size. Attach `art/avatar/source/teen-face-eyes-style-ref.webp` as the look for the eyes. The first round came back anime-styled with skin-coloured eye whites, so the eye rules are spelled out:

> Draw a face in the selected area only, for this expression: **confident half-smile**. Iris colour: teal. Draw the eyes the way the attached eye reference does, but keep the face **gender-neutral**, so it works with any hairstyle and outfit.
>
> Style: Western comic-book inking like the attached references, NOT anime or manga.
> - Eyes: medium size, a soft almond shape. The whites clearly WHITE (a clean off-white like #F4F1EA), never skin-coloured.
> - Iris: a solid flat colour with a black pupil and ONE small white highlight dot, flat halftone shading, no gradient or sparkle. The iris touches the upper lid.
> - Upper lid: one bold ink line of even weight that stops at the corner. No winged liner, no flick, no lashes, no thick lash line. Lower lid: a thin short line or nothing.
> - Eyebrows: fairly straight, medium-thick ink strokes with only a slight arch. Not thin, not sharply arched, not plucked-looking.
> - Mouth: simple ink lines, no lip colour, no lip shading, no defined lower lip. Teeth white, tongue pink if open.
>
> Keep the head bald. Nothing outside the selection changes. Transparent background.

Then, one at a time on a fresh copy of the base, the same message with: **big laugh** (violet), **focused and determined** (amber), **relaxed and calm** (green), **surprised** (brown), **cheeky wink** (teal). If the eyes drift back towards anime, reply: "Eyes too anime: make the whites clearly white, drop the winged liner, rounder almond shape." If it reads too feminine or masculine: "Make it more neutral: straighter brows, even lid line with no flick, plain mouth line."

**T4: hair** (attach `art/avatar/source/teen-face-confident-chatgpt.webp`, the confident face on our head, plus style refs 01, 02 and 05). Don't use the select tool for hair: it has to reach past the head outline. Every style is drawn in **periwinkle** on that same face, one per image, and Claude splits it into front and back layers and recolours it into all ten colours. Attach the confident face fresh each time, never the last result.

**First message:**

> Take the attached teen face and keep it EXACTLY as it is: same head size and position, skin, ears, eyes, eyebrows, nose, mouth, neck, shoulders, lighting and framing, and a transparent background. Only add HAIR to it, in this style: **textured crop: short, choppy layers on top with a slightly messy fringe**.
>
> Rules for the hair:
> - Colour: ALL of the hair in one flat colour, medium periwinkle blue-violet (about #7B7FE0), with darker periwinkle halftone shading, bold black ink outlines and strands, and the same thin magenta rim on the left and thin cyan rim on the right as the head. No other hair colours or highlights.
> - It covers the whole top of the bald head: no skin showing at the crown or hairline.
> - Eyes and eyebrows stay fully visible: any fringe stops above the eyebrows.
> - Ears can be partly covered, but don't move them.
> - Hair only: no hats, headbands, clips, bows, beads or other accessories.
> - Teen hair in the screen-print comic style of the references (bold ink, flat colour, halftone): not realistic, not anime, no glossy shine streaks.
> - Shaved, faded or very short areas are periwinkle stubble (fine periwinkle halftone dots), never skin.
> - Keep the whole hairstyle inside the image, with transparent space around it.

**Then, one at a time** (the same confident face attached again each time):

> Same again on a fresh copy of the face, with this hairstyle: **curtains: a middle part with longer bangs swept to each side, ear length**. Same periwinkle colour and rules.

Then the same message with each of these:
- **undercut: a longer top swept over to one side, very short sides** (sides as stubble)
- **high top fade: a tall, flat-topped block of tight curls, faded sides** (sides as stubble)
- **buzz cut: very short all over** (stubble over the whole top)
- **wolf cut: shaggy layers, messy fringe, longer at the back of the neck**
- **long straight hair with a middle part, falling over the shoulders**
- **high ponytail, the rest pulled back smoothly**
- **messy bun on top of the head, with a few loose strands**
- **box braids, long, falling over the shoulders**
- **locs, shoulder length, chunky**
- **big rounded afro**
- **pixie cut: short and soft, with a side-swept fringe**
- **curly mid-length hair, shoulder length, loose curls**
- **two Dutch braids running back from the hairline**

Styles aren't labelled by gender in the app; anyone picks any style.

**Check before sending each one to Claude:** the face underneath shouldn't have moved or changed size. If ChatGPT redraws the face, say: "Keep the face exactly as attached, only add the hair."

**T5 and T6: outfits and hats.** Use Prompts 5 and 6 above, attaching the teen faces instead of the little-kid ones and replacing "little-kid" with "teen" in the first message of each. Teen extras worth adding: bomber jacket, oversized hoodie with a doodle print, varsity jacket, utility vest, headphones around the neck, bucket hat, beanie with doodle patches.

## Doodle icons (one chat; attach style-refs 01, 07 and 09)

Every emoji in the app gets a kid-drawn neon doodle instead: 7 sheets of 12, in a fixed order so Claude can match each icon to the emoji it replaces. Send the **first message** with the first list, then the others one at a time.

**First message** (if you can, also attach a photo of a real drawing by your kid; nothing helps more):

> Draw a SHEET of 12 small drawings in a 4 × 3 grid: 4 across, 3 rows, in exactly the order listed (left to right, top row first).
>
> Each one must look like it was really drawn by a 5-year-old with a glowing neon marker or crayon, NOT like a designed icon:
> - shaky, wobbly lines of uneven thickness, drawn in one go; lines overshoot, don't quite meet, and have small gaps
> - lopsided and NOT symmetrical: one side bigger than the other, things tilted, a bit squashed or stretched
> - wrong proportions and flat, childish perspective (a bed seen from the side and the top at once, a dog with a huge head)
> - simple shapes, few details; any fill is a quick scribble that goes outside the lines
> - no straight edges, no perfect circles, no neat curves, no clean geometry, no polished or vector look
>
> Then make the marker lines glow like neon: one bright neon colour per drawing, taking turns through pink, cyan, green, orange, violet and yellow, with a soft glow along the lines.
>
> Keep every drawing about the same size, centred in its own cell, with plenty of empty space around it; drawings must not touch or overlap. No text, numbers or labels. Transparent background.
>
> Sheet 1: **1** an unmade bed, **2** a broom, **3** a laundry basket, **4** a plate with a fork, **5** a trash can, **6** a puppy face, **7** a cat face, **8** a plant in a pot, **9** a smiling tooth, **10** a bathtub with bubbles, **11** a stack of books, **12** a pencil.

**Then, one at a time** ("Same style and rules, just as messy and lopsided, next sheet:"):

> Sheet 2: **1** piano keys, **2** a soccer ball, **3** a bicycle, **4** a teddy bear, **5** a T-shirt, **6** a sandwich, **7** a car, **8** a little sprout, **9** a flexing arm, **10** a person sitting cross-legged meditating, **11** a laptop, **12** a phone.

> Sheet 3: **1** a pill capsule, **2** a shopping cart, **3** a sponge with bubbles, **4** a toothbrush, **5** a backpack, **6** a star, **7** a gift box with a bow, **8** an ice cream cone, **9** a pizza slice, **10** a game controller, **11** a TV, **12** a movie clapperboard.

> Sheet 4: **1** a cupcake, **2** a playground slide, **3** a crescent moon, **4** a paint palette with a brush, **5** an open book, **6** a swimmer in waves, **7** a ticket, **8** a puzzle piece, **9** a popcorn box, **10** a crown, **11** a unicorn head, **12** a friendly dragon.

> Sheet 5: **1** a diamond gem, **2** a trophy, **3** a sun rising over a hill, **4** a sun, **5** an hourglass, **6** a sword, **7** a rolled scroll, **8** a castle, **9** a wizard hat, **10** sparkles, **11** a shield, **12** a gear.

> Sheet 6: **1** two crossed swords, **2** a gold coin, **3** a flame, **4** a lightning bolt, **5** a target with an arrow in the middle, **6** a dice, **7** a speaker with sound waves, **8** a big check mark, **9** a party popper with confetti, **10** a speech bubble, **11** a treasure map, **12** a smiling wizard face.

> Sheet 7: **1** a pair of eyes, **2** smiling lips, **3** a pair of eyebrows, **4** a comb and scissors, **5** a jacket, **6** a top hat, **7** a pair of glasses, **8** a trophy cup with a star, **9** a heart, **10** a magic wand, **11** a rocket, **12** a rainbow.

Send Claude each sheet as it comes. Claude cuts the icons apart, cleans the edges and swaps them in for the emoji.

If a sheet comes back too neat: "Start over from scratch. Much messier, like a real 5-year-old drew it: shaky uneven lines that don't meet, lopsided, not symmetrical, scribbled fill outside the lines."

## If something goes wrong

- **A grey-and-white checkerboard behind the art:** that's fine. ChatGPT often paints a fake "transparent" checkerboard into the image. As long as the art has a solid black outline, Claude removes it.

- **Background isn't transparent:** "Start over from scratch. The background must be transparent: no paper, no floor, no colour behind the art."
- **The style has drifted** (soft painting, gradients, 3D look): "Start over from scratch in the screen-print style from my first message: bold ink, flat colours, halftone dots, no gradients."
- **It drew a template, labels or a preview:** "Start over from scratch. Never draw guides, labels or previews; I only need the art."
- **The eyes look like cartoon stickers** (glossy, outlined, glowing): "Start over from scratch. Draw the eyes into the face in bold ink like references 07 and 08: heavy upper lid line, flat colour, halftone, one small highlight, no outline, no glow, no lashes."
- **The hair isn't periwinkle, or has streaks of other colours:** "Start over from scratch. All of the hair must be one flat periwinkle blue-violet (#7B7FE0) with darker periwinkle shading; I'll recolour it myself."
- **The clothes are orange, tan or brown:** "Start over from scratch. No orange, tan, beige, peach, brown or skin-like colours on the clothes; I need to tell clothes from skin."
- **The face changed** (different eyes, mouth or head): "Start over from scratch on the attached face. Keep the face exactly as it is and only add hair."
- **It looks too old or too edgy:** "Start over from scratch. This is a little kid of about 5: rounder face, bigger eyes, friendlier."
