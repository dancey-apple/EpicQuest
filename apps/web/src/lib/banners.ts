import type { DateString } from "@epicquest/shared";

/**
 * Banner art for the top of Today. Wide images (about 5:2) with the
 * busy part on the right, behind the hero, and room on the left for text.
 * Add a file to public/banners and list it here.
 */
export const BANNERS = [
  "/banners/arcane-library.webp",
  "/banners/neon-city-street.webp",
  "/banners/neon-cats-workshop.webp",
  "/banners/neon-cats-lab.webp",
  "/banners/neon-cats-alley.webp",
] as const;

/** One banner per day, the same for everyone in the guild, cycling through the set. */
export function bannerForDay(date: DateString): string {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return BANNERS[((day % BANNERS.length) + BANNERS.length) % BANNERS.length]!;
}
