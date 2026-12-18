import { and, asc, eq, isNull } from "drizzle-orm";
import { guilds, members, sessions, type Db, type Guild, type Member, type User } from "@epicquest/db";
import {
  AVATARS,
  MEMBER_COLORS,
  avatarSchema,
  createGuildSchema,
  guildSettingsSchema,
  joinGuildSchema,
  memberProfileSchema,
  pinSchema,
  youngMemberSchema,
  type CreateGuildInput,
  type GuildSettingsInput,
  type MemberProfileInput,
  type MemberRole,
  type YoungMemberInput,
} from "@epicquest/shared";
import { hashSecret, newInviteCode } from "./crypto";
import { isAdmin, requireAdmin, type Actor, type Executor } from "./context";
import { conflict, forbidden, invalid, notFound } from "./errors";

async function uniqueInviteCode(db: Executor): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = newInviteCode();
    const taken = await db.query.guilds.findFirst({ where: eq(guilds.inviteCode, code) });
    if (!taken) return code;
  }
  throw new Error("Could not generate a unique invite code");
}

async function nextColor(db: Executor, guildId: string): Promise<string> {
  const rows = await db.select({ color: members.color }).from(members).where(eq(members.guildId, guildId));
  const used = new Set(rows.map((r) => r.color));
  return MEMBER_COLORS.find((c) => !used.has(c)) ?? MEMBER_COLORS[rows.length % MEMBER_COLORS.length]!;
}

export async function createGuild(db: Db, user: User, raw: CreateGuildInput): Promise<{ guild: Guild; member: Member }> {
  const input = createGuildSchema.parse(raw);
  return db.transaction(async (tx) => {
    const [guild] = await tx
      .insert(guilds)
      .values({
        name: input.name,
        type: input.type,
        timeZone: input.timeZone,
        // Families check kids' work by default; groups and solo players trust themselves.
        requireApproval: input.type === "family",
        inviteCode: await uniqueInviteCode(tx),
      })
      .returning();
    const [member] = await tx
      .insert(members)
      .values({
        guildId: guild!.id,
        userId: user.id,
        role: "owner",
        displayName: user.name,
        avatar: AVATARS[0],
        color: MEMBER_COLORS[0],
      })
      .returning();
    return { guild: guild!, member: member! };
  });
}

export async function joinGuild(db: Db, user: User, rawCode: string): Promise<{ guild: Guild; member: Member }> {
  const parsed = joinGuildSchema.safeParse({ code: rawCode });
  if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "code");
  const guild = await db.query.guilds.findFirst({ where: eq(guilds.inviteCode, parsed.data.code) });
  if (!guild) throw invalid("No guild has that invite code. Check it and try again.", "code");
  if (guild.type === "solo") throw invalid("Solo guilds can't be joined.", "code");

  const existing = await db.query.members.findFirst({
    where: and(eq(members.guildId, guild.id), eq(members.userId, user.id)),
  });
  if (existing?.archivedAt) throw forbidden("You were removed from this guild. Ask its guild master to add you back.");
  if (existing) return { guild, member: existing };

  const [member] = await db
    .insert(members)
    .values({
      guildId: guild.id,
      userId: user.id,
      role: "member",
      displayName: user.name,
      avatar: AVATARS[1],
      color: await nextColor(db, guild.id),
    })
    .returning();
  return { guild, member: member! };
}

export interface Membership {
  member: Member;
  guild: Guild;
}

export async function listMemberships(db: Db, userId: string): Promise<Membership[]> {
  const rows = await db
    .select({ member: members, guild: guilds })
    .from(members)
    .innerJoin(guilds, eq(members.guildId, guilds.id))
    .where(and(eq(members.userId, userId), isNull(members.archivedAt)))
    .orderBy(asc(guilds.createdAt));
  return rows;
}

export async function listMembers(
  db: Executor,
  guildId: string,
  { includeArchived = false } = {},
): Promise<Member[]> {
  return db.query.members.findMany({
    where: includeArchived
      ? eq(members.guildId, guildId)
      : and(eq(members.guildId, guildId), isNull(members.archivedAt)),
    orderBy: (m, { asc }) => [asc(m.createdAt)],
  });
}

export async function getMember(db: Executor, actor: Actor, memberId: string): Promise<Member> {
  const member = await db.query.members.findFirst({
    where: and(eq(members.id, memberId), eq(members.guildId, actor.guild.id)),
  });
  if (!member) throw notFound("That member");
  return member;
}

export async function updateGuildSettings(db: Db, actor: Actor, raw: GuildSettingsInput): Promise<Guild> {
  requireAdmin(actor);
  const input = guildSettingsSchema.parse(raw);
  const [guild] = await db
    .update(guilds)
    .set({
      name: input.name,
      timeZone: input.timeZone,
      requireApproval: input.requireApproval,
      goldPerUnit: input.goldPerUnit,
      currency: input.currency,
    })
    .where(eq(guilds.id, actor.guild.id))
    .returning();
  return guild!;
}

export async function regenerateInviteCode(db: Db, actor: Actor): Promise<string> {
  requireAdmin(actor);
  const code = await uniqueInviteCode(db);
  await db.update(guilds).set({ inviteCode: code }).where(eq(guilds.id, actor.guild.id));
  return code;
}

export async function addYoungMember(db: Db, actor: Actor, raw: YoungMemberInput): Promise<Member> {
  requireAdmin(actor);
  if (actor.guild.type === "solo") throw invalid("Solo guilds can't have young members. Create a family guild instead.");
  const input = youngMemberSchema.parse(raw);
  const [member] = await db
    .insert(members)
    .values({
      guildId: actor.guild.id,
      userId: null,
      role: "young",
      displayName: input.displayName,
      avatar: input.avatar,
      color: input.color,
      ageBand: input.ageBand,
      pinHash: input.pin ? await hashSecret(input.pin) : null,
    })
    .returning();
  return member!;
}

/** Admins can edit anyone; everyone can edit their own name, avatar and color. */
export async function updateMemberProfile(
  db: Db,
  actor: Actor,
  memberId: string,
  raw: MemberProfileInput,
): Promise<Member> {
  const target = await getMember(db, actor, memberId);
  const self = target.id === actor.member.id;
  if (!self && !isAdmin(actor)) throw forbidden();
  const input = memberProfileSchema.parse(raw);
  const [member] = await db
    .update(members)
    .set({
      displayName: input.displayName,
      ...(input.avatar ? { avatar: input.avatar } : {}),
      color: input.color,
      // Only admins set age bands, and only young members have one.
      ...(isAdmin(actor) && target.role === "young" && input.ageBand ? { ageBand: input.ageBand } : {}),
    })
    .where(eq(members.id, target.id))
    .returning();
  return member!;
}

/** Sets a member's avatar (an emoji or a built hero). Same rules as profile edits. */
export async function setMemberAvatar(db: Db, actor: Actor, memberId: string, avatar: string): Promise<Member> {
  const target = await getMember(db, actor, memberId);
  if (target.id !== actor.member.id && !isAdmin(actor)) throw forbidden();
  const parsed = avatarSchema.safeParse(avatar);
  if (!parsed.success) throw invalid("That hero couldn't be saved. Try building it again.");
  const [member] = await db.update(members).set({ avatar: parsed.data }).where(eq(members.id, target.id)).returning();
  return member!;
}

/** Sets or clears a PIN. Admins manage young members' PINs; adults manage their own. */
export async function setMemberPin(db: Db, actor: Actor, memberId: string, pin: string | null): Promise<void> {
  const target = await getMember(db, actor, memberId);
  const self = target.id === actor.member.id;
  const adminForYoung = isAdmin(actor) && target.role === "young";
  if (!adminForYoung && !(self && target.role !== "young")) throw forbidden();
  if (pin !== null) {
    const parsed = pinSchema.safeParse(pin);
    if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "pin");
  }
  await db
    .update(members)
    .set({ pinHash: pin ? await hashSecret(pin) : null, pinFailures: 0, pinLockedUntil: null })
    .where(eq(members.id, target.id));
}

/** Only the owner changes roles, and only between officer and adventurer. */
export async function setMemberRole(db: Db, actor: Actor, memberId: string, role: MemberRole): Promise<void> {
  if (actor.member.role !== "owner") throw forbidden("Only the guild master can change roles.");
  if (role !== "admin" && role !== "member") throw invalid("Choose officer or adventurer.");
  const target = await getMember(db, actor, memberId);
  if (target.id === actor.member.id) throw invalid("You can't change your own role.");
  if (target.role === "young" || target.role === "owner") throw invalid("That member's role can't be changed.");
  await db.update(members).set({ role }).where(eq(members.id, target.id));
}

/** Removes a member from the guild while keeping their history. */
export async function archiveMember(db: Db, actor: Actor, memberId: string): Promise<void> {
  requireAdmin(actor);
  const target = await getMember(db, actor, memberId);
  if (target.id === actor.member.id) throw invalid("You can't remove yourself.");
  if (target.role === "owner") throw forbidden("The guild master can't be removed.");
  if (target.role === "admin" && actor.member.role !== "owner") {
    throw forbidden("Only the guild master can remove an officer.");
  }
  if (target.archivedAt) throw conflict("That member was already removed.");
  await db.transaction(async (tx) => {
    await tx.update(members).set({ archivedAt: new Date() }).where(eq(members.id, target.id));
    await tx.update(sessions).set({ activeMemberId: null }).where(eq(sessions.activeMemberId, target.id));
  });
}
