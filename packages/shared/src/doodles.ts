/**
 * Kid-drawn neon doodles that replace emoji around the app. The files are
 * apps/web/public/doodles/<name>.webp; an emoji without a doodle still
 * shows as itself.
 */
export const DOODLES: Record<string, string> = {
  // Quest pictures
  "🛏️": "bed", "🧹": "broom", "🧺": "laundry", "🍽️": "plate", "🗑️": "trash", "🐶": "puppy",
  "🐱": "cat", "🪴": "plant", "🦷": "tooth", "🛁": "bath", "📚": "books", "✏️": "pencil",
  "🎹": "piano", "⚽": "soccer", "🚲": "bike", "🧸": "teddy", "👕": "tshirt", "🥪": "sandwich",
  "🚗": "car", "🌱": "sprout", "💪": "muscle", "🧘": "meditate", "💻": "laptop", "📞": "phone",
  "💊": "pill", "🛒": "cart", "🧽": "sponge", "🪥": "toothbrush", "🎒": "backpack", "⭐": "star",
  // Reward pictures
  "🎁": "gift", "🍦": "icecream", "🍕": "pizza", "🎮": "controller", "📺": "tv", "🎬": "clapper",
  "🧁": "cupcake", "🛝": "slide", "🌙": "moon", "🎨": "palette", "📖": "book", "🏊": "swim",
  "🎟️": "ticket", "🧩": "puzzle", "🍿": "popcorn", "👑": "crown", "🦄": "unicorn", "🐉": "dragon",
  "💎": "gem", "🏆": "trophy",
  // The app's own icons
  "🌅": "sunrise", "☀️": "sun", "⏳": "hourglass", "🗡️": "sword", "📜": "scroll", "🏰": "castle",
  "🎩": "tophat", "✨": "sparkles", "🛡️": "shield", "⚙️": "gear", "⚔️": "swords", "🪙": "coin",
  "🔥": "flame", "⚡": "bolt", "🎯": "target2", "🎲": "dice", "🔊": "speaker", "✅": "check",
  "🎉": "party", "💬": "speech", "🗺️": "map", "🧙": "wizard", "👀": "eyes", "👄": "lips",
  "〰️": "brows", "💇": "comb", "🧥": "jacket", "👓": "glasses", "🥇": "cup", "❤️": "heart",
  "🪄": "wand", "🚀": "rocket", "🌈": "rainbow", "💵": "money",
};

export function doodleFor(icon: string): string | undefined {
  return DOODLES[icon];
}
