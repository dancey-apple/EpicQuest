"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_RECIPE, encodeRecipe, randomRecipe } from "@epicquest/shared";
import { avatarSrc, Button } from "./ui";

/**
 * A random starting hero for a new kid, with a button to roll another.
 * Submits as the form's `avatar` field; kids can change it later in the builder.
 */
export function RandomHeroPicker({ name = "avatar" }: { name?: string }) {
  const [hero, setHero] = useState(() => encodeRecipe(DEFAULT_RECIPE));
  const ref = useRef<HTMLDivElement>(null);
  const roll = () => setHero(encodeRecipe(randomRecipe()));

  useEffect(() => {
    // Random only in the browser, so server and client render the same first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    roll();
    // A new hero for the next kid once the form is submitted and reset.
    const form = ref.current?.closest("form");
    form?.addEventListener("reset", roll);
    return () => form?.removeEventListener("reset", roll);
  }, []);

  return (
    <div ref={ref} className="flex items-center gap-4">
      <input type="hidden" name={name} value={hero} />
      {/* eslint-disable-next-line @next/next/no-img-element -- generated per recipe */}
      <img src={avatarSrc(hero, 112)} alt="Starting hero" className="size-28 rounded-full bg-ink-800 object-cover ring-2 ring-arcane-400/50" />
      <div className="flex flex-col gap-2">
        <Button type="button" variant="secondary" onClick={roll}>
          🎲 Roll another
        </Button>
        <p className="max-w-56 text-sm text-ink-400">They can change everything later on their Hero page.</p>
      </div>
    </div>
  );
}
