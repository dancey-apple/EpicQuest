import parts from "./avatar-parts.json";

/**
 * A built avatar, stored in a member's `avatar` field as a short string
 * ("r:" + fields joined by "."), so every place that shows an avatar can
 * tell a built hero from a legacy emoji with no schema change.
 */
export interface AvatarRecipe {
  tone: number;
  hair: string | null; // style id, or null for bald
  hairColour: string;
  eyes: string;
  brows: string;
  mouth: string;
  outfit: string; // style id
  outfitColour: string | null; // for styles made in several colours
  headwear: string | null;
  headwearColour: string | null;
  faceGear: string | null;
}

export interface StyleOption {
  id: string;
  colours: string[];
}

export const AVATAR_PARTS = parts as {
  tones: number[];
  eyes: string[];
  brows: string[];
  mouths: string[];
  hair: StyleOption[];
  outfits: StyleOption[];
  headwear: StyleOption[];
  faceGear: string[];
  hairHide: string[];
  scalpCut: string[];
  palettes: { hair: Record<string, string>; clothes: Record<string, string> };
};

const PREFIX = "r:";
const NONE = "-";

export function isAvatarRecipe(avatar: string): boolean {
  return avatar.startsWith(PREFIX);
}

export const DEFAULT_RECIPE: AvatarRecipe = {
  tone: 3,
  hair: "spiky-crop",
  hairColour: "brown",
  eyes: "curious-teal",
  brows: "curious",
  mouth: "small-smile",
  outfit: "tee",
  outfitColour: "teal",
  headwear: null,
  headwearColour: null,
  faceGear: null,
};

export function encodeRecipe(r: AvatarRecipe): string {
  const opt = (v: string | null) => v ?? NONE;
  return (
    PREFIX +
    [r.tone, opt(r.hair), r.hairColour, r.eyes, r.brows, r.mouth, r.outfit, opt(r.outfitColour), opt(r.headwear), opt(r.headwearColour), opt(r.faceGear)].join(".")
  );
}

const find = (list: StyleOption[], id: string | null) => (id ? list.find((s) => s.id === id) : undefined);

/** Reads a recipe string; returns null if it's not a valid recipe for the current parts. */
export function decodeRecipe(avatar: string): AvatarRecipe | null {
  if (!isAvatarRecipe(avatar)) return null;
  const f = avatar.slice(PREFIX.length).split(".");
  if (f.length !== 11) return null;
  const opt = (v: string) => (v === NONE ? null : v);
  const r: AvatarRecipe = {
    tone: Number(f[0]),
    hair: opt(f[1]!),
    hairColour: f[2]!,
    eyes: f[3]!,
    brows: f[4]!,
    mouth: f[5]!,
    outfit: f[6]!,
    outfitColour: opt(f[7]!),
    headwear: opt(f[8]!),
    headwearColour: opt(f[9]!),
    faceGear: opt(f[10]!),
  };
  return isValidRecipe(r) ? r : null;
}

function colourOk(style: StyleOption | undefined, colour: string | null): boolean {
  if (!style) return false;
  return style.colours.length === 0 ? colour === null : colour !== null && style.colours.includes(colour);
}

export function isValidRecipe(r: AvatarRecipe): boolean {
  const p = AVATAR_PARTS;
  if (!p.tones.includes(r.tone)) return false;
  if (r.hair !== null && !colourOk(find(p.hair, r.hair), r.hairColour)) return false;
  if (!p.eyes.includes(r.eyes) || !p.brows.includes(r.brows) || !p.mouths.includes(r.mouth)) return false;
  if (!colourOk(find(p.outfits, r.outfit), r.outfitColour)) return false;
  if (r.headwear !== null && !colourOk(find(p.headwear, r.headwear), r.headwearColour)) return false;
  if (r.headwear === null && r.headwearColour !== null) return false;
  if (r.faceGear !== null && !p.faceGear.includes(r.faceGear)) return false;
  return true;
}

/** A style's colour, kept if the style offers it, else its first colour (or none). */
export function fitColour(style: StyleOption | undefined, wanted: string | null): string | null {
  if (!style || style.colours.length === 0) return null;
  return wanted && style.colours.includes(wanted) ? wanted : style.colours[0]!;
}

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

export function randomRecipe(): AvatarRecipe {
  const p = AVATAR_PARTS;
  const hair = pick(p.hair);
  const outfit = pick(p.outfits);
  const hat = Math.random() < 0.3 ? pick(p.headwear) : null;
  return {
    tone: pick(p.tones),
    hair: hair.id,
    hairColour: pick(hair.colours),
    eyes: pick(p.eyes),
    brows: pick(p.brows),
    mouth: pick(p.mouths),
    outfit: outfit.id,
    outfitColour: outfit.colours.length ? pick(outfit.colours) : null,
    headwear: hat?.id ?? null,
    headwearColour: hat && hat.colours.length ? pick(hat.colours) : null,
    faceGear: Math.random() < 0.15 ? pick(p.faceGear) : null,
  };
}

/** Image layers, bottom to top, with the masks to erase from them. Paths are relative to the art folder. */
export function recipeLayers(r: AvatarRecipe): Array<{ src: string; erase?: string }> {
  const p = AVATAR_PARTS;
  const withColour = (id: string, colour: string | null) => (colour ? `${id}-${colour}` : id);
  const hide = r.headwear && p.hairHide.includes(r.headwear) ? `hair-hide/${r.headwear}.webp` : undefined;
  const scalp = r.hair && p.scalpCut.includes(r.hair) ? `scalp-cut/${r.hair}.webp` : undefined;
  const layers: Array<{ src: string; erase?: string }> = [];
  if (r.hair) layers.push({ src: `back-hair/${r.hair}-${r.hairColour}.webp`, erase: hide });
  layers.push({ src: `base/round-tone${r.tone}.webp`, erase: scalp });
  layers.push({ src: `outfit/${withColour(r.outfit, r.outfitColour)}.webp` });
  layers.push({ src: `eyes/${r.eyes}.webp` }, { src: `brows/${r.brows}.webp` }, { src: `mouth/${r.mouth}.webp` });
  if (r.hair) layers.push({ src: `front-hair/${r.hair}-${r.hairColour}.webp`, erase: hide });
  if (r.headwear) layers.push({ src: `headwear/${withColour(r.headwear, r.headwearColour)}.webp` });
  if (r.faceGear) layers.push({ src: `face-gear/${r.faceGear}.webp` });
  return layers;
}
