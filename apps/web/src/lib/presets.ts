import type { TimeOfDay } from "@epicquest/shared";

export interface QuestPreset {
  key: string;
  title: string;
  icon: string;
  xp: number;
  gold: number;
  timeOfDay: TimeOfDay;
}

/** One-tap starting points for common chores. */
export const QUEST_PRESETS: QuestPreset[] = [
  { key: "bed", title: "Make your bed", icon: "🛏️", xp: 10, gold: 2, timeOfDay: "morning" },
  { key: "teeth", title: "Brush your teeth", icon: "🪥", xp: 5, gold: 1, timeOfDay: "morning" },
  { key: "dress", title: "Get dressed", icon: "👕", xp: 5, gold: 1, timeOfDay: "morning" },
  { key: "pet", title: "Feed the pet", icon: "🐶", xp: 10, gold: 3, timeOfDay: "morning" },
  { key: "backpack", title: "Pack your backpack", icon: "🎒", xp: 10, gold: 2, timeOfDay: "evening" },
  { key: "homework", title: "Do your homework", icon: "✏️", xp: 20, gold: 5, timeOfDay: "afternoon" },
  { key: "read", title: "Read for 20 minutes", icon: "📚", xp: 15, gold: 3, timeOfDay: "anytime" },
  { key: "toys", title: "Tidy your toys", icon: "🧸", xp: 10, gold: 2, timeOfDay: "evening" },
  { key: "table", title: "Set the table", icon: "🍽️", xp: 10, gold: 3, timeOfDay: "evening" },
  { key: "dishes", title: "Wash the dishes", icon: "🧽", xp: 20, gold: 5, timeOfDay: "evening" },
  { key: "trash", title: "Take out the trash", icon: "🗑️", xp: 15, gold: 4, timeOfDay: "evening" },
  { key: "laundry", title: "Put away laundry", icon: "🧺", xp: 15, gold: 4, timeOfDay: "anytime" },
  { key: "practice", title: "Practice your instrument", icon: "🎹", xp: 20, gold: 4, timeOfDay: "afternoon" },
  { key: "workout", title: "Work out", icon: "💪", xp: 20, gold: 5, timeOfDay: "anytime" },
];

export interface RewardPreset {
  key: string;
  title: string;
  icon: string;
  cost: number;
}

export const REWARD_PRESETS: RewardPreset[] = [
  { key: "screen", title: "30 minutes of screen time", icon: "🎮", cost: 30 },
  { key: "dessert", title: "Pick dessert", icon: "🍦", cost: 25 },
  { key: "dinner", title: "Pick what's for dinner", icon: "🍕", cost: 40 },
  { key: "movie", title: "Family movie night pick", icon: "🎬", cost: 50 },
  { key: "bedtime", title: "Stay up 30 minutes late", icon: "🌙", cost: 60 },
  { key: "outing", title: "Trip to the park", icon: "🛝", cost: 80 },
  { key: "skip", title: "Skip one chore", icon: "🎟️", cost: 75 },
];
