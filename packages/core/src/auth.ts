import { and, eq, isNull, ne } from "drizzle-orm";
import { guilds, members, sessions, users, type Db, type Guild, type Member, type Session, type User } from "@epicquest/db";
import { loginSchema, pinSchema, signupSchema, type LoginInput, type SignupInput } from "@epicquest/shared";
import { getDummyHash, hashSecret, newToken, sha256, verifySecret } from "./crypto";
import { conflict, DomainError, invalid, notFound } from "./errors";
import type { Executor } from "./context";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Sessions are extended when they have less than this left. */
const SESSION_RENEW_MS = 15 * 24 * 60 * 60 * 1000;

export const PIN_MAX_FAILURES = 5;
export const PIN_LOCK_MS = 5 * 60 * 1000;

export async function signUp(db: Db, raw: SignupInput): Promise<User> {
  const input = signupSchema.parse(raw);
  const existing = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (existing) throw conflict("An account with that email already exists. Try logging in.");
  const [user] = await db
    .insert(users)
    .values({ email: input.email, name: input.name, passwordHash: await hashSecret(input.password) })
    .returning();
  return user!;
}

export async function authenticate(db: Db, raw: LoginInput): Promise<User> {
  const input = loginSchema.parse(raw);
  const user = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  // Verify against a dummy hash when there's no user, so the response time
  // doesn't reveal which emails have accounts.
  const ok = await verifySecret(input.password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) throw new DomainError("unauthorized", "Email or password is incorrect.");
  return user;
}

export interface NewSession {
  /** Goes in the cookie. Only its hash is stored. */
  token: string;
  expiresAt: Date;
}

export async function createSession(
  db: Db,
  userId: string,
  activeMemberId: string | null = null,
  now = new Date(),
): Promise<NewSession> {
  const token = newToken();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: sha256(token), userId, activeMemberId, expiresAt });
  return { token, expiresAt };
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sha256(token)));
}

export interface SessionContext {
  session: Session;
  user: User;
  /** The profile this device is playing as, if one is chosen and still valid. */
  member: Member | null;
  guild: Guild | null;
  /** Set when the session was extended and the cookie should be re-sent. */
  renewedUntil?: Date;
}

export async function getSessionContext(db: Db, token: string, now = new Date()): Promise<SessionContext | null> {
  const id = sha256(token);
  const row = await db.query.sessions.findFirst({ where: eq(sessions.id, id) });
  if (!row) return null;
  if (row.expiresAt.getTime() <= now.getTime()) {
    await db.delete(sessions).where(eq(sessions.id, id));
    return null;
  }
  const user = await db.query.users.findFirst({ where: eq(users.id, row.userId) });
  if (!user) return null;

  let renewedUntil: Date | undefined;
  if (row.expiresAt.getTime() - now.getTime() < SESSION_RENEW_MS) {
    renewedUntil = new Date(now.getTime() + SESSION_TTL_MS);
    await db.update(sessions).set({ expiresAt: renewedUntil }).where(eq(sessions.id, id));
    row.expiresAt = renewedUntil;
  }

  let member: Member | null = null;
  let guild: Guild | null = null;
  if (row.activeMemberId) {
    const candidate = await db.query.members.findFirst({ where: eq(members.id, row.activeMemberId) });
    if (candidate && (await canUseProfile(db, user.id, candidate))) {
      member = candidate;
      guild = (await db.query.guilds.findFirst({ where: eq(guilds.id, candidate.guildId) })) ?? null;
    }
  }
  return { session: row, user, member: guild ? member : null, guild, renewedUntil };
}

/** The user's own active membership in a guild, if any. */
export async function findOwnMembership(db: Executor, userId: string, guildId: string): Promise<Member | undefined> {
  return db.query.members.findFirst({
    where: and(eq(members.guildId, guildId), eq(members.userId, userId), isNull(members.archivedAt)),
  });
}

/**
 * A device signed in as an adult can play as that adult, or as any young
 * member of a guild the adult belongs to.
 */
async function canUseProfile(db: Executor, userId: string, member: Member): Promise<boolean> {
  if (member.archivedAt) return false;
  if (member.userId === userId) return true;
  if (member.role !== "young") return false;
  const own = await findOwnMembership(db, userId, member.guildId);
  return !!own && own.role !== "young";
}

/** Profiles this device can switch to within a guild: the user's own, plus young members. */
export async function listProfiles(db: Db, userId: string, guildId: string): Promise<Member[]> {
  const own = await findOwnMembership(db, userId, guildId);
  if (!own) return [];
  const young = await db.query.members.findMany({
    where: and(
      eq(members.guildId, guildId),
      eq(members.role, "young"),
      isNull(members.archivedAt),
      ne(members.id, own.id),
    ),
    orderBy: (m, { asc }) => [asc(m.createdAt)],
  });
  return [own, ...young];
}

export interface SwitchCredentials {
  pin?: string;
  password?: string;
}

/**
 * Switches the device to another profile.
 *
 * - Leaving a young member's profile needs the adult's PIN, or their
 *   password if they have no PIN, so kids can't wander into the parent view.
 * - Switching into a young member's profile needs that member's PIN when it
 *   has one, unless an adult is the one switching.
 */
export async function switchProfile(
  db: Db,
  ctx: SessionContext,
  targetMemberId: string,
  creds: SwitchCredentials = {},
  now = new Date(),
): Promise<Member> {
  const target = await db.query.members.findFirst({ where: eq(members.id, targetMemberId) });
  if (!target || !(await canUseProfile(db, ctx.user.id, target))) throw notFound("That profile");

  const fromYoung = !ctx.member || ctx.member.role === "young";
  if (target.userId === ctx.user.id) {
    if (fromYoung && ctx.member) {
      if (target.pinHash) {
        await checkPin(db, target, creds.pin, now);
      } else if (!creds.password || !(await verifySecret(creds.password, ctx.user.passwordHash))) {
        throw new DomainError("unauthorized", "That password isn't right.", "password");
      }
    }
  } else if (target.pinHash && fromYoung) {
    await checkPin(db, target, creds.pin, now);
  }

  await db.update(sessions).set({ activeMemberId: target.id }).where(eq(sessions.id, ctx.session.id));
  return target;
}

/** Checks a member's PIN, locking it for a few minutes after repeated failures. */
export async function checkPin(db: Executor, member: Member, pin: string | undefined, now = new Date()): Promise<void> {
  if (!member.pinHash) return;
  if (member.pinLockedUntil && member.pinLockedUntil.getTime() > now.getTime()) {
    throw new DomainError("rate_limited", "Too many wrong tries. Wait a few minutes and try again.", "pin");
  }
  const ok = !!pin && pinSchema.safeParse(pin).success && (await verifySecret(pin, member.pinHash));
  if (ok) {
    if (member.pinFailures > 0 || member.pinLockedUntil) {
      await db.update(members).set({ pinFailures: 0, pinLockedUntil: null }).where(eq(members.id, member.id));
    }
    return;
  }
  const failures = member.pinFailures + 1;
  const locked = failures >= PIN_MAX_FAILURES;
  await db
    .update(members)
    .set({
      pinFailures: locked ? 0 : failures,
      pinLockedUntil: locked ? new Date(now.getTime() + PIN_LOCK_MS) : member.pinLockedUntil,
    })
    .where(eq(members.id, member.id));
  throw new DomainError("unauthorized", "That PIN isn't right.", "pin");
}

/** Points the session at a profile without credential checks; used right after login or joining. */
export async function setActiveMember(db: Db, sessionId: string, memberId: string | null): Promise<void> {
  await db.update(sessions).set({ activeMemberId: memberId }).where(eq(sessions.id, sessionId));
}

export async function changePassword(db: Db, user: User, current: string, next: string): Promise<void> {
  if (!(await verifySecret(current, user.passwordHash))) {
    throw new DomainError("unauthorized", "Your current password isn't right.", "current");
  }
  const parsed = signupSchema.shape.password.safeParse(next);
  if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "password");
  await db.update(users).set({ passwordHash: await hashSecret(next) }).where(eq(users.id, user.id));
}

/** Ends every other session for a user, e.g. after a password change. */
export async function deleteOtherSessions(db: Db, userId: string, keepSessionId: string): Promise<void> {
  await db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, keepSessionId)));
}

