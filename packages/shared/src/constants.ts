export const GUILD_TYPES = ["family", "group", "solo"] as const;
export type GuildType = (typeof GUILD_TYPES)[number];

export const GUILD_TYPE_LABELS: Record<GuildType, string> = {
  family: "Family",
  group: "Group",
  solo: "Solo",
};

/**
 * owner/admin manage the guild. member is an adult player.
 * young is a child profile with no account of its own.
 */
export const MEMBER_ROLES = ["owner", "admin", "member", "young"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: "Guild Master",
  admin: "Officer",
  member: "Adventurer",
  young: "Young Adventurer",
};

export function isAdminRole(role: MemberRole): boolean {
  return role === "owner" || role === "admin";
}

export const AGE_BANDS = ["little", "kid", "teen"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const AGE_BAND_LABELS: Record<AgeBand, string> = {
  little: "Little (4–6)",
  kid: "Kid (7–11)",
  teen: "Teen (12+)",
};

export const TIMES_OF_DAY = ["morning", "afternoon", "evening", "anytime"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  anytime: "Anytime",
};

export const TIME_OF_DAY_ICONS: Record<TimeOfDay, string> = {
  morning: "🌅",
  afternoon: "☀️",
  evening: "🌙",
  anytime: "⏳",
};

export const SCHEDULE_TYPES = ["once", "daily", "weekly"] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];

/**
 * assigned: every assignee gets their own copy each time it occurs.
 * rotating: one copy each time, handed to the assignees in turn.
 * open: one copy each time, anyone in the guild can claim it.
 */
export const ASSIGNMENT_MODES = ["assigned", "rotating", "open"] as const;
export type AssignmentMode = (typeof ASSIGNMENT_MODES)[number];

export const ASSIGNMENT_MODE_LABELS: Record<AssignmentMode, string> = {
  assigned: "Everyone listed does it",
  rotating: "Take turns",
  open: "Up for grabs",
};

export const QUEST_STATUSES = ["todo", "submitted", "approved"] as const;
export type QuestStatus = (typeof QUEST_STATUSES)[number];

export const REDEMPTION_STATUSES = ["pending", "fulfilled", "declined"] as const;
export type RedemptionStatus = (typeof REDEMPTION_STATUSES)[number];

export const LEDGER_KINDS = ["quest", "redemption", "refund", "adjustment"] as const;
export type LedgerKind = (typeof LEDGER_KINDS)[number];

/** Weekday numbers follow Date#getUTCDay: 0 = Sunday … 6 = Saturday. */
export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const QUEST_ICONS = [
  "🛏️", "🧹", "🧺", "🍽️", "🗑️", "🐶", "🐱", "🪴", "🦷", "🛁",
  "📚", "✏️", "🎹", "⚽", "🚲", "🧸", "👕", "🥪", "🚗", "🌱",
  "💪", "🧘", "💻", "📞", "💊", "🛒", "🧽", "🪥", "🎒", "⭐",
] as const;

export const REWARD_ICONS = [
  "🎁", "🍦", "🍕", "🎮", "📺", "🎬", "🧁", "🛝", "🌙", "🎨",
  "📖", "🏊", "🎟️", "🧩", "🍿", "👑", "🦄", "🐉", "💎", "🏆",
] as const;

export const AVATARS = [
  "🧙", "🧝", "🧛", "🧜", "🧚", "🦸", "🥷", "🤴", "👸", "🧞",
  "🐉", "🦄", "🦊", "🐺", "🦁", "🐯", "🐻", "🐼", "🐸", "🦖",
] as const;

export const MEMBER_COLORS = [
  "#a855f7", "#ec4899", "#f97316", "#eab308", "#22c55e",
  "#06b6d4", "#3b82f6", "#6366f1", "#f43f5e", "#14b8a6",
] as const;

export const CURRENCIES = ["USD", "CAD", "EUR", "GBP", "AUD", "NZD"] as const;
