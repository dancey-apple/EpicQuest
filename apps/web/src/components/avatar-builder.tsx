"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AVATAR_PARTS,
  DEFAULT_RECIPE,
  decodeRecipe,
  encodeRecipe,
  fitColour,
  randomRecipe,
  type AvatarRecipe,
  type StyleOption,
} from "@epicquest/shared";
import type { ActionResult } from "@/server/actions";
import { celebrate } from "./celebrate";
import { avatarSrc, Button, cx } from "./ui";
import { Glyph } from "./glyph";

type Tab = "skin" | "eyes" | "brows" | "mouth" | "hair" | "outfit" | "hat" | "glasses";

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: "skin", label: "Skin", icon: "🎨" },
  { id: "eyes", label: "Eyes", icon: "👀" },
  { id: "brows", label: "Brows", icon: "〰️" },
  { id: "mouth", label: "Mouth", icon: "👄" },
  { id: "hair", label: "Hair", icon: "💇" },
  { id: "outfit", label: "Outfit", icon: "🧥" },
  { id: "hat", label: "Hat", icon: "🎩" },
  { id: "glasses", label: "Glasses", icon: "👓" },
];

const P = AVATAR_PARTS;
const nice = (id: string) => id.replace(/-/g, " ");
const styleOf = (list: StyleOption[], id: string | null) => list.find((s) => s.id === id);

/** The picture for a recipe; it keeps showing the last picture until the new one has loaded. */
function Preview({ recipe }: { recipe: AvatarRecipe }) {
  const src = avatarSrc(encodeRecipe(recipe), 512, "bust");
  const [shown, setShown] = useState(src);
  const loading = shown !== src;
  return (
    <div className="relative mx-auto aspect-[800/768] w-full max-w-sm overflow-hidden rounded-3xl bg-gradient-to-b from-arcane-700/40 to-ink-950 ring-1 ring-arcane-400/40">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated per recipe */}
      <img src={shown} alt="Your hero" className="absolute inset-0 size-full object-contain" />
      {loading && (
        // eslint-disable-next-line @next/next/no-img-element -- preloads the next picture
        <img src={src} alt="" className="absolute inset-0 size-full object-contain opacity-0" onLoad={() => setShown(src)} />
      )}
      {loading && <span className="absolute right-3 top-3 size-4 animate-ping rounded-full bg-arcane-300" aria-hidden />}
    </div>
  );
}

function Tile({
  recipe,
  selected,
  label,
  onPick,
  crop = "head",
  empty = false,
}: {
  recipe: AvatarRecipe;
  selected: boolean;
  label: string;
  onPick: () => void;
  crop?: "head" | "bust";
  empty?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      className={cx(
        "relative aspect-square overflow-hidden rounded-2xl bg-ink-800 ring-2 transition active:scale-95",
        selected ? "ring-gold-400 shadow-[0_0_16px_rgb(251_191_36/0.5)]" : "ring-ink-700 hover:ring-arcane-400",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- generated per recipe */}
      <img src={avatarSrc(encodeRecipe(recipe), 96, crop)} alt="" loading="lazy" className={cx("size-full object-cover", empty && "opacity-60")} />
      {empty && <span className="absolute inset-x-0 bottom-1 text-center text-xs font-extrabold text-ink-100">None</span>}
    </button>
  );
}

function Swatches({
  colours,
  palette,
  value,
  onPick,
  label,
}: {
  colours: string[];
  palette: Record<string, string>;
  value: string | null;
  onPick: (c: string) => void;
  label: string;
}) {
  if (colours.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {colours.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          aria-pressed={value === c}
          aria-label={nice(c)}
          title={nice(c)}
          className={cx(
            "size-10 rounded-full ring-2 ring-offset-2 ring-offset-ink-900 transition active:scale-90",
            value === c ? "ring-gold-400" : "ring-transparent hover:ring-ink-500",
          )}
          style={{ background: palette[c] }}
        />
      ))}
    </div>
  );
}

/**
 * Build a hero: a big preview, a tab per part, and pictures of each choice.
 * `save` stores the recipe string as the member's avatar.
 */
export function AvatarBuilder({
  initial,
  save,
}: {
  initial: string;
  save: (avatar: string) => Promise<ActionResult<unknown>>;
}) {
  const [recipe, setRecipe] = useState<AvatarRecipe>(() => decodeRecipe(initial) ?? DEFAULT_RECIPE);
  const [tab, setTab] = useState<Tab>("hair");
  const [pending, start] = useTransition();
  const saved = decodeRecipe(initial);
  const dirty = !saved || encodeRecipe(saved) !== encodeRecipe(recipe);
  const set = (patch: Partial<AvatarRecipe>) => setRecipe((r) => ({ ...r, ...patch }));
  const with_ = (patch: Partial<AvatarRecipe>): AvatarRecipe => ({ ...recipe, ...patch });

  const onSave = () =>
    start(async () => {
      const result = await save(encodeRecipe(recipe));
      if (!result.ok) return void toast.error(result.error);
      celebrate();
      toast.success("Your hero is ready!", { icon: "✨" });
    });

  const grid = "grid grid-cols-4 gap-2 sm:grid-cols-6";
  const hairStyle = styleOf(P.hair, recipe.hair);
  const outfitStyle = styleOf(P.outfits, recipe.outfit);
  const hatStyle = styleOf(P.headwear, recipe.headwear);

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="flex flex-col gap-3">
        <Preview recipe={recipe} />
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => setRecipe(randomRecipe())}>
            🎲 Surprise me
          </Button>
          <Button onClick={onSave} disabled={pending || !dirty}>
            {pending ? "Saving…" : dirty ? "Save hero" : "Saved ✓"}
          </Button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Hero parts">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                "flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-xs font-extrabold transition",
                tab === t.id ? "bg-arcane-500 text-white" : "bg-ink-800 text-ink-300 hover:text-ink-50",
              )}
            >
              <span aria-hidden className="text-xl"><Glyph icon={t.icon} /></span>
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="flex flex-col gap-3">
          {tab === "skin" && (
            <div className={grid}>
              {P.tones.map((t) => (
                <Tile key={t} recipe={with_({ tone: t })} selected={recipe.tone === t} label={`Skin ${t}`} onPick={() => set({ tone: t })} />
              ))}
            </div>
          )}
          {tab === "eyes" && (
            <div className={grid}>
              {P.eyes.map((e) => (
                <Tile key={e} recipe={with_({ eyes: e })} selected={recipe.eyes === e} label={nice(e)} onPick={() => set({ eyes: e })} />
              ))}
            </div>
          )}
          {tab === "brows" && (
            <div className={grid}>
              {P.brows.map((b) => (
                <Tile key={b} recipe={with_({ brows: b })} selected={recipe.brows === b} label={nice(b)} onPick={() => set({ brows: b })} />
              ))}
            </div>
          )}
          {tab === "mouth" && (
            <div className={grid}>
              {P.mouths.map((m) => (
                <Tile key={m} recipe={with_({ mouth: m })} selected={recipe.mouth === m} label={nice(m)} onPick={() => set({ mouth: m })} />
              ))}
            </div>
          )}
          {tab === "hair" && (
            <>
              <Swatches
                colours={hairStyle?.colours ?? P.hair[0]!.colours}
                palette={P.palettes.hair}
                value={recipe.hairColour}
                onPick={(c) => set({ hairColour: c })}
                label="Hair colour"
              />
              <div className={grid}>
                <Tile recipe={with_({ hair: null })} selected={recipe.hair === null} label="Bald" empty onPick={() => set({ hair: null })} />
                {P.hair.map((h) => {
                  const r = with_({ hair: h.id, hairColour: fitColour(h, recipe.hairColour)! });
                  return <Tile key={h.id} recipe={r} selected={recipe.hair === h.id} label={nice(h.id)} onPick={() => setRecipe(r)} />;
                })}
              </div>
            </>
          )}
          {tab === "outfit" && (
            <>
              <Swatches
                colours={outfitStyle?.colours ?? []}
                palette={P.palettes.clothes}
                value={recipe.outfitColour}
                onPick={(c) => set({ outfitColour: c })}
                label="Outfit colour"
              />
              <div className={grid}>
                {P.outfits.map((o) => {
                  const r = with_({ outfit: o.id, outfitColour: fitColour(o, recipe.outfitColour) });
                  return <Tile key={o.id} recipe={r} crop="bust" selected={recipe.outfit === o.id} label={nice(o.id)} onPick={() => setRecipe(r)} />;
                })}
              </div>
            </>
          )}
          {tab === "hat" && (
            <>
              <Swatches
                colours={hatStyle?.colours ?? []}
                palette={P.palettes.clothes}
                value={recipe.headwearColour}
                onPick={(c) => set({ headwearColour: c })}
                label="Hat colour"
              />
              <div className={grid}>
                <Tile
                  recipe={with_({ headwear: null, headwearColour: null })}
                  selected={recipe.headwear === null}
                  label="No hat"
                  empty
                  onPick={() => set({ headwear: null, headwearColour: null })}
                />
                {P.headwear.map((w) => {
                  const r = with_({ headwear: w.id, headwearColour: fitColour(w, recipe.headwearColour) });
                  return <Tile key={w.id} recipe={r} selected={recipe.headwear === w.id} label={nice(w.id)} onPick={() => setRecipe(r)} />;
                })}
              </div>
            </>
          )}
          {tab === "glasses" && (
            <div className={grid}>
              <Tile recipe={with_({ faceGear: null })} selected={recipe.faceGear === null} label="No glasses" empty onPick={() => set({ faceGear: null })} />
              {P.faceGear.map((g) => (
                <Tile key={g} recipe={with_({ faceGear: g })} selected={recipe.faceGear === g} label={nice(g)} onPick={() => set({ faceGear: g })} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
