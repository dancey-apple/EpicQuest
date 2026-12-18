import { z } from "zod";
import {
  AGE_BANDS,
  ASSIGNMENT_MODES,
  CURRENCIES,
  GUILD_TYPES,
  SCHEDULE_TYPES,
  TIMES_OF_DAY,
} from "./constants";
import { isDateString, isValidTimeZone } from "./dates";
import { decodeRecipe, isAvatarRecipe } from "./avatar";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

const dateString = z.string().refine(isDateString, "Use a valid date");
const timeZone = z.string().refine(isValidTimeZone, "Unknown time zone");

/** An emoji, or a built hero recipe ("r:…") that matches the current parts. */
export const avatarSchema = z
  .string()
  .min(1)
  .max(200)
  .refine((v) => (isAvatarRecipe(v) ? decodeRecipe(v) !== null : v.length <= 16), "That avatar isn't valid");

export const pinSchema = z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));

export const signupSchema = z.object({
  name: trimmed(1, 60, "Name"),
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200, "Password is too long"),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const passwordSchema = signupSchema.shape.password;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createGuildSchema = z.object({
  name: trimmed(1, 60, "Guild name"),
  type: z.enum(GUILD_TYPES),
  timeZone,
});
export type CreateGuildInput = z.infer<typeof createGuildSchema>;

export const joinGuildSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,12}$/, "Invite codes are 6–12 letters and numbers"),
});

export const guildSettingsSchema = z.object({
  name: trimmed(1, 60, "Guild name"),
  timeZone,
  requireApproval: z.boolean(),
  /** Gold per one unit of real currency; null turns cash-outs off. */
  goldPerUnit: z.number().int().min(1).max(100_000).nullable(),
  currency: z.enum(CURRENCIES),
});
export type GuildSettingsInput = z.infer<typeof guildSettingsSchema>;

export const youngMemberSchema = z.object({
  displayName: trimmed(1, 30, "Name"),
  avatar: avatarSchema,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  ageBand: z.enum(AGE_BANDS),
  pin: pinSchema.optional(),
});
export type YoungMemberInput = z.infer<typeof youngMemberSchema>;

export const memberProfileSchema = z.object({
  displayName: trimmed(1, 30, "Name"),
  avatar: avatarSchema.optional(), // changed separately by the hero builder
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  ageBand: z.enum(AGE_BANDS).nullable(),
});
export type MemberProfileInput = z.infer<typeof memberProfileSchema>;

export const questTemplateSchema = z
  .object({
    title: trimmed(1, 80, "Title"),
    description: optionalText(500),
    icon: z.string().min(1).max(16),
    xp: z.number().int().min(0).max(1000),
    gold: z.number().int().min(0).max(1000),
    scheduleType: z.enum(SCHEDULE_TYPES),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    startDate: dateString,
    endDate: dateString.nullable(),
    timeOfDay: z.enum(TIMES_OF_DAY),
    assignmentMode: z.enum(ASSIGNMENT_MODES),
    assigneeIds: z.array(z.string().min(1)).max(50),
    /** null follows the guild's setting. */
    requireApproval: z.boolean().nullable(),
  })
  .superRefine((q, ctx) => {
    if (q.scheduleType === "weekly" && q.weekdays.length === 0) {
      ctx.addIssue({ code: "custom", path: ["weekdays"], message: "Pick at least one day" });
    }
    if (q.assignmentMode !== "open" && q.assigneeIds.length === 0) {
      ctx.addIssue({ code: "custom", path: ["assigneeIds"], message: "Pick who does this quest" });
    }
    if (q.endDate && q.endDate < q.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date is before the start date" });
    }
  });
export type QuestTemplateInput = z.infer<typeof questTemplateSchema>;

export const rewardSchema = z.object({
  title: trimmed(1, 80, "Title"),
  description: optionalText(300),
  icon: z.string().min(1).max(16),
  cost: z.number().int().min(1, "Cost must be at least 1 gold").max(100_000),
  /** null means unlimited. */
  stock: z.number().int().min(0).max(10_000).nullable(),
  requiresApproval: z.boolean(),
});
export type RewardInput = z.infer<typeof rewardSchema>;

export const cashOutSchema = z.object({
  units: z.number().int().min(1, "Cash out at least 1").max(1000),
});

export const adjustmentSchema = z
  .object({
    memberId: z.string().min(1),
    xp: z.number().int().min(-10_000).max(10_000),
    gold: z.number().int().min(-10_000).max(10_000),
    note: trimmed(1, 120, "Reason"),
  })
  .refine((a) => a.xp !== 0 || a.gold !== 0, { message: "Change XP or gold", path: ["gold"] });
