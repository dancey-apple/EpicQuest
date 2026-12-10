import { sql } from "drizzle-orm";
import { blob, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type {
  AgeBand,
  AssignmentMode,
  GuildType,
  LedgerKind,
  MemberRole,
  QuestStatus,
  RedemptionStatus,
  ScheduleType,
  TimeOfDay,
} from "@epicquest/shared";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`);

/** Adult accounts. Young members have no user row. */
export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    /** SHA-256 of the cookie token; the token itself is never stored. */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The guild member this device is currently playing as. */
    activeMemberId: text("active_member_id").references(() => members.id, { onDelete: "set null" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** One-time password reset links. Only the SHA-256 of the token is stored. */
export const passwordResets = sqliteTable(
  "password_resets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("password_resets_user_idx").on(t.userId)],
);

export const guilds = sqliteTable("guilds", {
  id: id(),
  name: text("name").notNull(),
  type: text("type").$type<GuildType>().notNull(),
  timeZone: text("time_zone").notNull().default("UTC"),
  /** Default for quests that don't set their own. */
  requireApproval: integer("require_approval", { mode: "boolean" }).notNull(),
  /** Gold per one unit of real currency. Null disables cash-outs. */
  goldPerUnit: integer("gold_per_unit"),
  currency: text("currency").notNull().default("USD"),
  inviteCode: text("invite_code").notNull().unique(),
  createdAt: createdAt(),
});

export const members = sqliteTable(
  "members",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<MemberRole>().notNull(),
    displayName: text("display_name").notNull(),
    avatar: text("avatar").notNull(),
    color: text("color").notNull(),
    ageBand: text("age_band").$type<AgeBand>(),
    pinHash: text("pin_hash"),
    pinFailures: integer("pin_failures").notNull().default(0),
    pinLockedUntil: integer("pin_locked_until", { mode: "timestamp_ms" }),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("members_guild_idx").on(t.guildId),
    uniqueIndex("members_guild_user_idx").on(t.guildId, t.userId),
  ],
);

export const questTemplates = sqliteTable(
  "quest_templates",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    icon: text("icon").notNull(),
    xp: integer("xp").notNull(),
    gold: integer("gold").notNull(),
    scheduleType: text("schedule_type").$type<ScheduleType>().notNull(),
    /** Bitmask of weekdays, bit 0 = Sunday. */
    weekdays: integer("weekdays").notNull().default(0),
    startDate: text("start_date").notNull(),
    endDate: text("end_date"),
    timeOfDay: text("time_of_day").$type<TimeOfDay>().notNull(),
    assignmentMode: text("assignment_mode").$type<AssignmentMode>().notNull(),
    assigneeIds: text("assignee_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
    /** Null follows the guild's setting. */
    requireApproval: integer("require_approval", { mode: "boolean" }),
    /** Asks for a photo when the quest is turned in. */
    requirePhoto: integer("require_photo", { mode: "boolean" }).notNull().default(false),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdById: text("created_by_id").references(() => members.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("quest_templates_guild_idx").on(t.guildId)],
);

export const questInstances = sqliteTable(
  "quest_instances",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    templateId: text("template_id")
      .notNull()
      .references(() => questTemplates.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    /**
     * Keeps generation idempotent: the assignee's id for "assigned" quests
     * (one copy each), and "" for rotating and open quests (one copy total).
     */
    slot: text("slot").notNull(),
    /** Null while an open quest is unclaimed. */
    assigneeId: text("assignee_id").references(() => members.id, { onDelete: "set null" }),
    status: text("status").$type<QuestStatus>().notNull().default("todo"),
    /** Snapshot of the reward when the copy was made. */
    xp: integer("xp").notNull(),
    gold: integer("gold").notNull(),
    requireApproval: integer("require_approval", { mode: "boolean" }).notNull(),
    completedById: text("completed_by_id").references(() => members.id, { onDelete: "set null" }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    reviewedById: text("reviewed_by_id").references(() => members.id, { onDelete: "set null" }),
    reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" }),
    /** Why a reviewer sent it back. */
    reviewNote: text("review_note"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("quest_instances_slot_idx").on(t.templateId, t.date, t.slot),
    index("quest_instances_guild_date_idx").on(t.guildId, t.date),
    index("quest_instances_guild_status_idx").on(t.guildId, t.status),
  ],
);

/**
 * A photo sent with a finished quest. Kept in the database (small, resized
 * JPEGs) so self-hosted and hosted installs need no file storage, and
 * deleted a while after the quest is reviewed.
 */
export const questProofs = sqliteTable(
  "quest_proofs",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    instanceId: text("instance_id")
      .notNull()
      .references(() => questInstances.id, { onDelete: "cascade" }),
    mimeType: text("mime_type").notNull(),
    data: blob("data", { mode: "buffer" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("quest_proofs_instance_idx").on(t.instanceId), index("quest_proofs_guild_idx").on(t.guildId)],
);

/** Append-only. Balances and levels are sums over this table. */
export const ledgerEntries = sqliteTable(
  "ledger_entries",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    kind: text("kind").$type<LedgerKind>().notNull(),
    xp: integer("xp").notNull().default(0),
    gold: integer("gold").notNull().default(0),
    note: text("note").notNull(),
    questInstanceId: text("quest_instance_id").references(() => questInstances.id, { onDelete: "set null" }),
    redemptionId: text("redemption_id").references(() => redemptions.id, { onDelete: "set null" }),
    createdById: text("created_by_id").references(() => members.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("ledger_member_idx").on(t.memberId),
    index("ledger_guild_idx").on(t.guildId),
    // A quest can pay out only once.
    uniqueIndex("ledger_quest_payout_idx")
      .on(t.questInstanceId)
      .where(sql`kind = 'quest'`),
  ],
);

export const rewards = sqliteTable(
  "rewards",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    icon: text("icon").notNull(),
    cost: integer("cost").notNull(),
    /** Null means unlimited. */
    stock: integer("stock"),
    /** When false, a purchase is fulfilled immediately. */
    requiresApproval: integer("requires_approval", { mode: "boolean" }).notNull().default(true),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("rewards_guild_idx").on(t.guildId)],
);

export const redemptions = sqliteTable(
  "redemptions",
  {
    id: id(),
    guildId: text("guild_id")
      .notNull()
      .references(() => guilds.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    /** Null for cash-outs. */
    rewardId: text("reward_id").references(() => rewards.id, { onDelete: "set null" }),
    kind: text("kind").$type<"reward" | "cashout">().notNull(),
    title: text("title").notNull(),
    icon: text("icon").notNull(),
    cost: integer("cost").notNull(),
    /** For cash-outs: what the guild owes, in cents. */
    cashCents: integer("cash_cents"),
    currency: text("currency"),
    status: text("status").$type<RedemptionStatus>().notNull().default("pending"),
    resolvedById: text("resolved_by_id").references(() => members.id, { onDelete: "set null" }),
    resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("redemptions_guild_status_idx").on(t.guildId, t.status),
    index("redemptions_member_idx").on(t.memberId),
  ],
);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Guild = typeof guilds.$inferSelect;
export type Member = typeof members.$inferSelect;
export type QuestTemplate = typeof questTemplates.$inferSelect;
export type QuestInstance = typeof questInstances.$inferSelect;
export type LedgerEntry = typeof ledgerEntries.$inferSelect;
export type Reward = typeof rewards.$inferSelect;
export type Redemption = typeof redemptions.$inferSelect;
export type QuestProof = typeof questProofs.$inferSelect;
export type PasswordReset = typeof passwordResets.$inferSelect;
