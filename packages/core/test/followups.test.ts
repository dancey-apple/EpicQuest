import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { guilds, members, questProofs, sessions, users, type Db } from "@epicquest/db";
import {
  authenticate,
  completeQuest,
  createGuild,
  createSession,
  createTemplate,
  deleteAccount,
  deleteGuild,
  getDayBoard,
  getProof,
  getSessionContext,
  isPasswordResetValid,
  joinGuild,
  leaveGuild,
  listMemberships,
  planAccountDeletion,
  PROOF_RETENTION_MS,
  requestPasswordReset,
  resetPassword,
  reviewQuest,
  setActiveMember,
  transferOwnership,
  withdrawQuest,
  type Actor,
} from "../src";
import { at, daily, makeGuild, makeUser, setupDb } from "./helpers";

let db: Db;
let cleanup: () => void;
beforeEach(async () => ({ db, cleanup } = await setupDb()));
afterEach(() => cleanup());

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const today = "2026-12-05";

async function photoQuest() {
  const fam = await makeGuild(db);
  await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id], requirePhoto: true, requireApproval: true }));
  const [quest] = await getDayBoard(db, fam.parent, today, at(today));
  return { fam, quest: quest!, kid: fam.actorFor(fam.kidA) };
}

describe("photo proof", () => {
  it("requires a photo when the quest goes to review", async () => {
    const { quest, kid } = await photoQuest();
    await expect(completeQuest(db, kid, quest.id, at(today))).rejects.toThrow(/needs a photo/);
    const result = await completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: JPEG });
    expect(result.status).toBe("submitted");
    const [view] = await getDayBoard(db, kid, today, at(today));
    expect(view!.hasProof).toBe(true);
    expect(view!.requirePhoto).toBe(true);
  });

  it("rejects files that aren't images, whatever they claim to be", async () => {
    const { quest, kid } = await photoQuest();
    await expect(
      completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: Buffer.from("<svg onload=alert(1)>") }),
    ).rejects.toThrow(/JPEG, PNG or WebP/);
  });

  it("lets officers skip the photo, since their work pays out straight away", async () => {
    const { fam, quest } = await photoQuest();
    const result = await completeQuest(db, fam.parent, quest.id, at(today));
    expect(result.status).toBe("approved");
  });

  it("shows the photo to the guild's reviewers and the kid, but not to siblings", async () => {
    const { fam, quest, kid } = await photoQuest();
    await completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: JPEG });
    expect((await getProof(db, fam.parent, quest.id)).data.equals(JPEG)).toBe(true);
    expect((await getProof(db, kid, quest.id)).mimeType).toBe("image/jpeg");
    await expect(getProof(db, fam.actorFor(fam.kidB), quest.id)).rejects.toThrow(/permission/);

    const other = await makeGuild(db);
    await expect(getProof(db, other.parent, quest.id)).rejects.toThrow(/wasn't found/);
  });

  it("drops the photo when the quest is sent back or taken back", async () => {
    const { fam, quest, kid } = await photoQuest();
    await completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: JPEG });
    await reviewQuest(db, fam.parent, quest.id, "reject", "Try again", at(today));
    expect(await db.query.questProofs.findFirst({ where: eq(questProofs.instanceId, quest.id) })).toBeUndefined();

    await completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: JPEG });
    await withdrawQuest(db, kid, quest.id);
    expect(await db.query.questProofs.findFirst({ where: eq(questProofs.instanceId, quest.id) })).toBeUndefined();
  });

  it("purges old photos when quests are reviewed", async () => {
    const { fam, quest, kid } = await photoQuest();
    await completeQuest(db, kid, quest.id, at(today), { mimeType: "image/jpeg", data: JPEG });
    const later = new Date(at(today).getTime() + PROOF_RETENTION_MS + 60_000);
    await reviewQuest(db, fam.parent, quest.id, "approve", undefined, later);
    expect(await db.query.questProofs.findFirst({ where: eq(questProofs.instanceId, quest.id) })).toBeUndefined();
  });
});

async function groupWithTwoAdults() {
  const owner = await makeUser(db, "Owner");
  const { guild, member } = await createGuild(db, owner, { name: "Roomies", type: "group", timeZone: "UTC" });
  const friend = await makeUser(db, "Friend");
  const joined = await joinGuild(db, friend, guild.inviteCode);
  const ownerActor: Actor = { guild, member };
  const friendActor: Actor = { guild, member: joined.member };
  return { owner, friend, guild, ownerActor, friendActor };
}

describe("leaving and handing over guilds", () => {
  it("lets a member leave and stops their sessions playing there", async () => {
    const { friend, friendActor, guild } = await groupWithTwoAdults();
    const { token } = await createSession(db, friend.id, friendActor.member.id);
    await leaveGuild(db, friendActor);
    expect(await listMemberships(db, friend.id)).toHaveLength(0);
    expect((await getSessionContext(db, token))!.member).toBeNull();
    // Removed members can't rejoin with the code on their own.
    await expect(joinGuild(db, friend, guild.inviteCode)).rejects.toThrow(/removed/);
  });

  it("makes the guild master hand over the guild before leaving", async () => {
    const { ownerActor, friendActor } = await groupWithTwoAdults();
    await expect(leaveGuild(db, ownerActor)).rejects.toThrow(/Hand the guild/);
    await transferOwnership(db, ownerActor, friendActor.member.id);
    const roles = await db.query.members.findMany({ where: eq(members.guildId, ownerActor.guild.id) });
    expect(roles.find((m) => m.id === friendActor.member.id)!.role).toBe("owner");
    expect(roles.find((m) => m.id === ownerActor.member.id)!.role).toBe("admin");
    await leaveGuild(db, { ...ownerActor, member: { ...ownerActor.member, role: "admin" } });
  });

  it("won't hand a guild to a kid or let others take it", async () => {
    const fam = await makeGuild(db);
    await expect(transferOwnership(db, fam.parent, fam.kidA.id)).rejects.toThrow(/grown-up/);
    const { friendActor, ownerActor } = await groupWithTwoAdults();
    await expect(transferOwnership(db, friendActor, ownerActor.member.id)).rejects.toThrow(/Only the guild master/);
  });

  it("deletes a guild and everything in it once the name is typed", async () => {
    const fam = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id] }));
    await expect(deleteGuild(db, fam.parent, "wrong")).rejects.toThrow(/Type the guild's name/);
    await deleteGuild(db, fam.parent, fam.guild.name);
    expect(await db.query.guilds.findFirst({ where: eq(guilds.id, fam.guild.id) })).toBeUndefined();
    expect(await db.query.members.findMany({ where: eq(members.guildId, fam.guild.id) })).toHaveLength(0);
    expect(await db.query.questTemplates.findMany()).toHaveLength(0);
  });
});

describe("deleting an account", () => {
  it("deletes the account, its sessions and guilds it runs alone", async () => {
    const fam = await makeGuild(db);
    await createSession(db, fam.owner.id, fam.parent.member.id);
    expect((await planAccountDeletion(db, fam.owner.id)).deletes.map((g) => g.id)).toEqual([fam.guild.id]);
    await expect(deleteAccount(db, fam.owner, "nope")).rejects.toThrow(/password/);
    await deleteAccount(db, fam.owner, "correct horse");
    expect(await db.query.users.findFirst({ where: eq(users.id, fam.owner.id) })).toBeUndefined();
    expect(await db.query.sessions.findMany({ where: eq(sessions.userId, fam.owner.id) })).toHaveLength(0);
    expect(await db.query.guilds.findFirst({ where: eq(guilds.id, fam.guild.id) })).toBeUndefined();
  });

  it("asks a guild master with other grown-ups to hand over first", async () => {
    const { owner, friend, guild, ownerActor, friendActor } = await groupWithTwoAdults();
    await expect(deleteAccount(db, owner, "correct horse")).rejects.toThrow(/Hand over Roomies/);
    // A plain member can go; the guild carries on.
    await deleteAccount(db, friend, "correct horse");
    expect(await db.query.guilds.findFirst({ where: eq(guilds.id, guild.id) })).toBeDefined();
    expect(await db.query.members.findFirst({ where: eq(members.id, friendActor.member.id) })).toBeUndefined();
    expect(ownerActor.member.role).toBe("owner");
  });
});

describe("password reset", () => {
  it("resets the password once and logs out every device", async () => {
    const user = await makeUser(db);
    const { token: sessionToken } = await createSession(db, user.id);
    const request = await requestPasswordReset(db, user.email.toUpperCase());
    expect(request).not.toBeNull();
    expect(await isPasswordResetValid(db, request!.token)).toBe(true);

    await expect(resetPassword(db, request!.token, "short")).rejects.toThrow(/at least 8/);
    await resetPassword(db, request!.token, "a brand new password");
    await expect(authenticate(db, { email: user.email, password: "correct horse" })).rejects.toThrow();
    await authenticate(db, { email: user.email, password: "a brand new password" });
    expect(await getSessionContext(db, sessionToken)).toBeNull();
    await expect(resetPassword(db, request!.token, "another password")).rejects.toThrow(/expired or was already used/);
  });

  it("doesn't reveal unknown emails, expires links, and limits requests", async () => {
    expect(await requestPasswordReset(db, "nobody@example.com")).toBeNull();
    const user = await makeUser(db);
    const now = new Date("2026-12-05T12:00:00Z");
    const first = await requestPasswordReset(db, user.email, now);
    const later = new Date(now.getTime() + 61 * 60 * 1000);
    expect(await isPasswordResetValid(db, first!.token, later)).toBe(false);
    await requestPasswordReset(db, user.email, now);
    await requestPasswordReset(db, user.email, now);
    expect(await requestPasswordReset(db, user.email, now)).toBeNull();
  });

  it("a used link cancels the account's other links", async () => {
    const user = await makeUser(db);
    const a = await requestPasswordReset(db, user.email);
    const b = await requestPasswordReset(db, user.email);
    await resetPassword(db, a!.token, "a brand new password");
    expect(await isPasswordResetValid(db, b!.token)).toBe(false);
  });
});

it("setActiveMember is still usable after leaving (sanity)", async () => {
  const { friend, friendActor } = await groupWithTwoAdults();
  const { token } = await createSession(db, friend.id);
  const ctx = await getSessionContext(db, token);
  await setActiveMember(db, ctx!.session.id, friendActor.member.id);
  await leaveGuild(db, friendActor);
  expect((await getSessionContext(db, token))!.member).toBeNull();
});
