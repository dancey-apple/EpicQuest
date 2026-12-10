/**
 * Total XP needed to reach a level. Level 1 starts at 0 XP and each level
 * takes 50 XP more than the one before: 0, 50, 150, 300, 500, …
 */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return 25 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  // Invert 25·L·(L−1) = xp and correct for floating-point error.
  let level = Math.floor((1 + Math.sqrt(1 + (4 * xp) / 25)) / 2);
  while (xpForLevel(level + 1) <= xp) level++;
  while (level > 1 && xpForLevel(level) > xp) level--;
  return level;
}

export interface LevelProgress {
  level: number;
  /** XP earned inside the current level. */
  current: number;
  /** XP the current level takes in total. */
  needed: number;
  /** 0–1 progress through the current level. */
  fraction: number;
}

export function levelProgress(totalXp: number): LevelProgress {
  const xp = Math.max(0, totalXp);
  const level = levelForXp(xp);
  const floor = xpForLevel(level);
  const needed = xpForLevel(level + 1) - floor;
  const current = xp - floor;
  return { level, current, needed, fraction: needed > 0 ? current / needed : 0 };
}

const TITLES: Array<[number, string]> = [
  [1, "Apprentice"],
  [3, "Squire"],
  [5, "Adventurer"],
  [8, "Knight"],
  [12, "Champion"],
  [17, "Hero"],
  [23, "Legend"],
];

export function titleForLevel(level: number): string {
  let title = TITLES[0]![1];
  for (const [min, name] of TITLES) if (level >= min) title = name;
  return title;
}
