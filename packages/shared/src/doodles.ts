/**
 * Kid-drawn neon doodles that replace emoji around the app. The files are
 * apps/web/public/doodles/<name>.webp; an emoji without a doodle yet still
 * shows as itself.
 */
export const DOODLES: Record<string, string> = {
  // Sheet 1
  "🛏️": "bed", "🧹": "broom", "🧺": "laundry", "🍽️": "plate", "🗑️": "trash", "🐶": "puppy",
  "🐱": "cat", "🪴": "plant", "🦷": "tooth", "🛁": "bath", "📚": "books", "✏️": "pencil",
};

export function doodleFor(icon: string): string | undefined {
  return DOODLES[icon];
}
