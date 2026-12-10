import { and, eq, gt, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { guilds, members, passwordResets, sessions, users, type Db, type Guild, type User } from "@epicquest/db";
import { emailSchema, passwordSchema } from "@epicquest/shared";
import { hashSecret, newToken, sha256, verifySecret } from "./crypto";
import type { Actor, Executor } from "./context";
import { conflict, DomainError, forbidden, invalid, notFound } from "./errors";
import { getMember } from "./guilds";

// ─── Leaving and handing over guilds ────────────────────────────────────────

/** Other adults (with their own accounts) still in the guild. */
async function otherAdults(db: Executor, guildId: string, exceptMemberId: string) {
  return db.query.members.findMany({
    where: and(
      eq(members.guildId, guildId),
      isNotNull(members.userId),
      isNull(members.archivedAt),
      ne(members.id, exceptMemberId),
    ),
  });
}

/** Stops every session of this user from playing as anyone in the guild. */
async function detachSessions(db: Executor, userId: string, guildId: string): Promise<void> {
  const guildMembers = db.select({ id: members.id }).from(members).where(eq(members.guildId, guildId));
  await db
    .update(sessions)
    .set({ activeMemberId: null })
    .where(and(eq(sessions.userId, userId), inArray(sessions.activeMemberId, guildMembers)));
}

/**
 * Leaves a guild. Your history stays with the guild, the same as when an
 * officer removes someone. The guild master has to hand the guild over (or
 * delete it) first.
 */
export async function leaveGuild(db: Db, actor: Actor): Promise<void> {
  const { member, guild } = actor;
  if (!member.userId) throw forbidden("Ask a grown-up to remove this profile.");
  if (member.role === "owner") {
    throw invalid("You're the guild master. Hand the guild to another grown-up first, or delete it.");
  }
  await db.transaction(async (tx) => {
    await tx.update(members).set({ archivedAt: new Date() }).where(eq(members.id, member.id));
    await detachSessions(tx, member.userId!, guild.id);
  });
}

/** Makes another grown-up the guild master. The old one becomes an officer. */
export async function transferOwnership(db: Db, actor: Actor, memberId: string): Promise<void> {
  if (actor.member.role !== "owner") throw forbidden("Only the guild master can hand over the guild.");
  const target = await getMember(db, actor, memberId);
  if (target.id === actor.member.id) throw invalid("You're already the guild master.");
  if (!target.userId || target.role === "young" || target.archivedAt) {
    throw invalid("Choose a grown-up who is still in the guild.");
  }
  await db.transaction(async (tx) => {
    await tx.update(members).set({ role: "owner" }).where(eq(members.id, target.id));
    await tx.update(members).set({ role: "admin" }).where(eq(members.id, actor.member.id));
  });
}

/**
 * Deletes a guild and everything in it: quests, history, rewards, kids'
 * profiles. The caller must type the guild's name to confirm.
 */
export async function deleteGuild(db: Db, actor: Actor, confirmName: string): Promise<void> {
  if (actor.member.role !== "owner") throw forbidden("Only the guild master can delete the guild.");
  if (confirmName.trim() !== actor.guild.name) throw invalid("Type the guild's name exactly to confirm.", "confirm");
  await deleteGuildData(db, actor.guild.id);
}

/** Removes a guild and every row that belongs to it. */
async function deleteGuildData(db: Executor, guildId: string): Promise<void> {
  const guildMembers = db.select({ id: members.id }).from(members).where(eq(members.guildId, guildId));
  // Sessions point at members with ON DELETE SET NULL; clear them explicitly
  // so nothing depends on the database enforcing foreign keys.
  await db.update(sessions).set({ activeMemberId: null }).where(inArray(sessions.activeMemberId, guildMembers));
  // Everything else hangs off the guild with ON DELETE CASCADE.
  await db.delete(guilds).where(eq(guilds.id, guildId));
}

// ─── Deleting an account ────────────────────────────────────────────────────

export interface AccountDeletionPlan {
  /** Guilds you run alone: they're deleted along with your account. */
  deletes: Guild[];
  /** Guilds you run with other grown-ups: hand them over first. */
  blockers: Guild[];
}

export async function planAccountDeletion(db: Executor, userId: string): Promise<AccountDeletionPlan> {
  const owned = await db
    .select({ guild: guilds, member: members })
    .from(members)
    .innerJoin(guilds, eq(members.guildId, guilds.id))
    .where(and(eq(members.userId, userId), eq(members.role, "owner"), isNull(members.archivedAt)));
  const plan: AccountDeletionPlan = { deletes: [], blockers: [] };
  for (const { guild, member } of owned) {
    const others = await otherAdults(db, guild.id, member.id);
    (others.length > 0 ? plan.blockers : plan.deletes).push(guild);
  }
  return plan;
}

/**
 * Deletes a user, their sessions, their memberships and history, and any
 * guild they run alone (kids' profiles included).
 */
export async function deleteAccount(db: Db, user: User, password: string): Promise<void> {
  if (!(await verifySecret(password, user.passwordHash))) {
    throw new DomainError("unauthorized", "That password isn't right.", "password");
  }
  const plan = await planAccountDeletion(db, user.id);
  if (plan.blockers.length > 0) {
    const names = plan.blockers.map((g) => g.name).join(", ");
    throw conflict(`Hand over ${names} to another grown-up first, so the guild isn't left without a master.`);
  }
  await db.transaction(async (tx) => {
    for (const guild of plan.deletes) await deleteGuildData(tx, guild.id);
    // Memberships, ledger entries and redemptions cascade from the member rows.
    await tx.delete(members).where(eq(members.userId, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    await tx.delete(passwordResets).where(eq(passwordResets.userId, user.id));
    await tx.delete(users).where(eq(users.id, user.id));
  });
}

// ─── Password reset ─────────────────────────────────────────────────────────

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
/** At most this many reset links per account per hour. */
const RESET_LIMIT = 3;

export interface PasswordResetRequest {
  user: User;
  /** Goes in the link. Only its hash is stored. */
  token: string;
  expiresAt: Date;
}

/**
 * Starts a password reset. Returns null when there's no such account or it
 * asked too often; callers must respond the same way either way so the
 * form doesn't reveal who has an account.
 */
export async function requestPasswordReset(db: Db, rawEmail: string, now = new Date()): Promise<PasswordResetRequest | null> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "email");
  const user = await db.query.users.findFirst({ where: eq(users.email, parsed.data) });
  if (!user) return null;
  const recent = await db.query.passwordResets.findMany({
    where: and(eq(passwordResets.userId, user.id), gt(passwordResets.createdAt, new Date(now.getTime() - PASSWORD_RESET_TTL_MS))),
  });
  if (recent.length >= RESET_LIMIT) return null;
  const token = newToken();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
  await db.insert(passwordResets).values({ id: sha256(token), userId: user.id, expiresAt, createdAt: now });
  return { user, token, expiresAt };
}

async function findUsableReset(db: Executor, token: string, now: Date) {
  const reset = await db.query.passwordResets.findFirst({ where: eq(passwordResets.id, sha256(token)) });
  if (!reset || reset.usedAt || reset.expiresAt.getTime() <= now.getTime()) return null;
  return reset;
}

/** Whether a reset link still works, so the page can say so before the form. */
export async function isPasswordResetValid(db: Db, token: string, now = new Date()): Promise<boolean> {
  return !!(await findUsableReset(db, token, now));
}

/** Sets a new password from a reset link and logs out every device. */
export async function resetPassword(db: Db, token: string, password: string, now = new Date()): Promise<User> {
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "password");
  const passwordHash = await hashSecret(password);
  return db.transaction(async (tx) => {
    const reset = await findUsableReset(tx, token, now);
    if (!reset) throw invalid("That reset link has expired or was already used. Ask for a new one.");
    const used = await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(and(eq(passwordResets.id, reset.id), isNull(passwordResets.usedAt)))
      .returning({ id: passwordResets.id });
    if (used.length === 0) throw invalid("That reset link was already used. Ask for a new one.");
    const [user] = await tx.update(users).set({ passwordHash }).where(eq(users.id, reset.userId)).returning();
    if (!user) throw notFound("That account");
    // Any other outstanding links stop working too.
    await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt)));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    return user;
  });
}
