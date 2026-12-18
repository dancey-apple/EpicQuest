import { doodleFor } from "@epicquest/shared";

/**
 * An icon: the kid-drawn doodle for an emoji when there is one, otherwise
 * the emoji. Sized in em, so it drops in wherever an emoji was text.
 */
export function Glyph({ icon, className }: { icon: string; className?: string }) {
  const doodle = doodleFor(icon);
  if (!doodle) return <>{icon}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small static icon, sized in em
    <img src={`/doodles/${doodle}.webp`} alt="" aria-hidden className={["inline-block size-[1.3em] align-[-0.25em]", className].filter(Boolean).join(" ")} />
  );
}
