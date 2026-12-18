import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@epicquest/db";
import {
  adjustBalance,
  archiveMember,
  archiveTemplate,
  authenticate,
  cashOut,
  claimQuest,
  completeQuest,
  countReviewQueue,
  createReward,
  createSession,
  createTemplate,
  DomainError,
  getBalance,
  getDayBoard,
  getHeroStats,
  getSessionContext,
  joinGuild,
  listProfiles,
  listReviewQueue,
  outstandingCash,
  purchaseReward,
  resolveRedemption,
  reviewQuest,
  setActiveMember,
  signUp,
  switchProfile,
  updateTemplate,
  withdrawQuest,
  createGuild,
  SESSION_TTL_MS,
} from "../src";
import { at, daily, makeGuild, makeUser, setupDb } from "./helpers";

let db: Db;
let cleanup: () => void;
beforeEach(async () => ({ db, cleanup } = await setupDb()));
afterEach(() => cleanup());

const code = (p: Promise<unknown>) =>
  p.then(
    () => "resolved",
    (e) => (e instanceof DomainError ? e.code : `unexpected: ${String(e)}`),
  );

describe("accounts and sessions", () => {
  it("signs up, rejects duplicates and checks passwords", async () => {
    await signUp(db, { name: "Sam", email: "Sam@Example.com ", password: "long enough" });
    expect(await code(signUp(db, { name: "Sam", email: "sam@example.com", password: "long enough" }))).toBe("conflict");
    const user = await authenticate(db, { email: "SAM@example.com", password: "long enough" });
    expect(user.email).toBe("sam@example.com");
    expect(user.passwordHash).not.toContain("long enough");
    expect(await code(authenticate(db, { email: "sam@example.com", password: "wrong pass" }))).toBe("unauthorized");
    expect(await code(authenticate(db, { email: "nobody@example.com", password: "whatever" }))).toBe("unauthorized");
  });

  it("stores only a hash of the token, expires and renews sessions", async () => {
    const user = await makeUser(db);
    const start = new Date("2026-12-01T00:00:00Z");
    const { token } = await createSession(db, user.id, null, start);
    const rows = await db.query.sessions.findMany();
    expect(rows[0]!.id).not.toBe(token);

    const later = new Date(start.getTime() + SESSION_TTL_MS - 1000);
    const ctx = await getSessionContext(db, token, later);
    expect(ctx?.user.id).toBe(user.id);
    expect(ctx?.renewedUntil).toBeDefined();

    const expired = new Date(later.getTime() + SESSION_TTL_MS + 1000);
    expect(await getSessionContext(db, token, expired)).toBeNull();
    expect(await getSessionContext(db, "not-a-token")).toBeNull();
  });
});

describe("guilds", () => {
  it("lets adults join with an invite code, but not solo guilds", async () => {
    const { guild } = await makeGuild(db);
    const other = await makeUser(db, "Grandma");
    const { member } = await joinGuild(db, other, guild.inviteCode.toLowerCase());
    expect(member.role).toBe("member");
    // Joining twice returns the same membership.
    expect((await joinGuild(db, other, guild.inviteCode)).member.id).toBe(member.id);
    expect(await code(joinGuild(db, other, "NOPE1234"))).toBe("invalid");

    const loner = await makeUser(db);
    const solo = await createGuild(db, loner, { name: "Me", type: "solo", timeZone: "UTC" });
    expect(await code(joinGuild(db, other, solo.guild.inviteCode))).toBe("invalid");
  });

  it("only lets officers manage the guild", async () => {
    const fam = await makeGuild(db);
    const kid = fam.actorFor(fam.kidA);
    expect(await code(createTemplate(db, kid, daily({ assigneeIds: [fam.kidA.id] })))).toBe("forbidden");
    expect(await code(archiveMember(db, kid, fam.kidB.id))).toBe("forbidden");
    expect(await code(archiveMember(db, fam.parent, fam.parent.member.id))).toBe("invalid");
  });
});

describe("shared-device profiles", () => {
  it("guards switching with PINs and the parent's password", async () => {
    const fam = await makeGuild(db);
    const { token } = await createSession(db, fam.owner.id, fam.parent.member.id);
    const ctx = async () => (await getSessionContext(db, token))!;

    const profiles = await listProfiles(db, fam.owner.id, fam.guild.id);
    expect(profiles.map((p) => p.displayName)).toEqual(["Parent", "Ada", "Bo"]);

    // The parent can hop into a kid's profile without the kid's PIN.
    await switchProfile(db, await ctx(), fam.kidA.id);
    expect((await ctx()).member?.id).toBe(fam.kidA.id);

    // Kid to kid: Bo has no PIN; coming back to Ada needs hers.
    await switchProfile(db, await ctx(), fam.kidB.id);
    expect(await code(switchProfile(db, await ctx(), fam.kidA.id, { pin: "9999" }))).toBe("unauthorized");
    await switchProfile(db, await ctx(), fam.kidA.id, { pin: "1234" });

    // Back to the parent needs the password (no parent PIN set).
    expect(await code(switchProfile(db, await ctx(), fam.parent.member.id))).toBe("unauthorized");
    await switchProfile(db, await ctx(), fam.parent.member.id, { password: "correct horse" });
    expect((await ctx()).member?.role).toBe("owner");
  });

  it("locks a PIN after repeated wrong tries", async () => {
    const fam = await makeGuild(db);
    const { token } = await createSession(db, fam.owner.id, fam.kidB.id);
    const now = new Date("2026-12-09T10:00:00Z");
    for (let i = 0; i < 5; i++) {
      const ctx = (await getSessionContext(db, token))!;
      expect(await code(switchProfile(db, ctx, fam.kidA.id, { pin: "0000" }, now))).toBe("unauthorized");
    }
    const ctx = (await getSessionContext(db, token))!;
    expect(await code(switchProfile(db, ctx, fam.kidA.id, { pin: "1234" }, now))).toBe("rate_limited");
    const later = new Date(now.getTime() + 6 * 60 * 1000);
    await switchProfile(db, ctx, fam.kidA.id, { pin: "1234" }, later);
  });

  it("drops profiles that were removed or belong to other guilds", async () => {
    const fam = await makeGuild(db);
    const stranger = await makeGuild(db);
    const { token } = await createSession(db, fam.owner.id, stranger.kidA.id);
    expect((await getSessionContext(db, token))!.member).toBeNull();
    const ctx = (await getSessionContext(db, token))!;
    expect(await code(switchProfile(db, ctx, stranger.kidA.id))).toBe("not_found");

    await setActiveMember(db, ctx.session.id, fam.kidB.id);
    await archiveMember(db, fam.parent, fam.kidB.id);
    expect((await getSessionContext(db, token))!.member).toBeNull();
  });
});

describe("quests", () => {
  it("gives each assignee their own copy, once per day", async () => {
    const fam = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id, fam.kidB.id] }));
    const day = at("2026-12-09");
    const board = await getDayBoard(db, fam.parent, undefined, day);
    expect(board.map((q) => q.assignee?.displayName).sort()).toEqual(["Ada", "Bo"]);
    // Viewing again doesn't duplicate.
    expect(await getDayBoard(db, fam.parent, undefined, day)).toHaveLength(2);
  });

  it("rotates turns and skips removed members", async () => {
    const fam = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ title: "Dishes", assignmentMode: "rotating", assigneeIds: [fam.kidA.id, fam.kidB.id] }));
    const who = async (date: string) =>
      (await getDayBoard(db, fam.parent, date, at(date)))[0]?.assignee?.displayName;
    expect(await who("2026-12-01")).toBe("Ada");
    expect(await who("2026-12-02")).toBe("Bo");
    expect(await who("2026-12-03")).toBe("Ada");
    await archiveMember(db, fam.parent, fam.kidA.id);
    expect(await who("2026-12-05")).toBe("Bo");
  });

  it("runs the family loop: submit, approve, get paid, level up", async () => {
    const fam = await makeGuild(db);
    const kid = fam.actorFor(fam.kidA);
    await createTemplate(db, fam.parent, daily({ xp: 60, gold: 7, assigneeIds: [fam.kidA.id] }));
    const now = at("2026-12-09");
    const [quest] = await getDayBoard(db, kid, undefined, now);

    const result = await completeQuest(db, kid, quest!.id, now);
    expect(result.status).toBe("submitted");
    expect(await getBalance(db, fam.kidA.id)).toEqual({ xp: 0, gold: 0 });
    expect(await code(completeQuest(db, kid, quest!.id, now))).toBe("conflict");

    expect(await countReviewQueue(db, fam.parent)).toBe(1);
    expect(await countReviewQueue(db, kid)).toBe(0);
    expect(await code(reviewQuest(db, kid, quest!.id, "approve"))).toBe("forbidden");

    const { levelUp } = await reviewQuest(db, fam.parent, quest!.id, "approve", undefined, now);
    expect(levelUp).toEqual({ from: 1, to: 2 });
    expect(await getBalance(db, fam.kidA.id)).toEqual({ xp: 60, gold: 7 });
    expect(await code(reviewQuest(db, fam.parent, quest!.id, "approve"))).toBe("conflict");

    const stats = await getHeroStats(db, kid, fam.kidA.id, now);
    expect(stats).toMatchObject({ questsCompleted: 1, streak: 1, title: "Apprentice" });
    expect(stats.progress.level).toBe(2);
  });

  it("sends rejected work back with a note, and lets kids withdraw", async () => {
    const fam = await makeGuild(db);
    const kid = fam.actorFor(fam.kidA);
    await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id] }));
    const now = at("2026-12-09");
    const [quest] = await getDayBoard(db, kid, undefined, now);

    await completeQuest(db, kid, quest!.id, now);
    await withdrawQuest(db, kid, quest!.id);
    await completeQuest(db, kid, quest!.id, now);
    await reviewQuest(db, fam.parent, quest!.id, "reject", "Pillows too!");
    const [after] = await getDayBoard(db, kid, undefined, now);
    expect(after).toMatchObject({ status: "todo", reviewNote: "Pillows too!" });
    expect(await getBalance(db, fam.kidA.id)).toEqual({ xp: 0, gold: 0 });
  });

  it("pays officers and quests without approval straight away", async () => {
    const fam = await makeGuild(db);
    const now = at("2026-12-09");
    await createTemplate(db, fam.parent, daily({ title: "Mow", assigneeIds: [fam.parent.member.id] }));
    await createTemplate(db, fam.parent, daily({ title: "Read", assigneeIds: [fam.kidB.id], requireApproval: false }));
    const board = await getDayBoard(db, fam.parent, undefined, now);
    const mow = board.find((q) => q.title === "Mow")!;
    const read = board.find((q) => q.title === "Read")!;
    expect((await completeQuest(db, fam.parent, mow.id, now)).status).toBe("approved");
    expect((await completeQuest(db, fam.actorFor(fam.kidB), read.id, now)).status).toBe("approved");
    expect(await getBalance(db, fam.kidB.id)).toEqual({ xp: 10, gold: 5 });
  });

  it("stops kids touching quests that aren't theirs, and other guilds' quests", async () => {
    const fam = await makeGuild(db);
    const other = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id] }));
    const now = at("2026-12-09");
    const [quest] = await getDayBoard(db, fam.parent, undefined, now);
    expect(await code(completeQuest(db, fam.actorFor(fam.kidB), quest!.id, now))).toBe("forbidden");
    expect(await code(completeQuest(db, other.parent, quest!.id, now))).toBe("not_found");
    expect(await code(reviewQuest(db, other.parent, quest!.id, "approve"))).toBe("not_found");
  });

  it("lets one person claim an open quest", async () => {
    const fam = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ title: "Walk dog", assignmentMode: "open" }));
    const now = at("2026-12-09");
    const [quest] = await getDayBoard(db, fam.parent, undefined, now);
    await claimQuest(db, fam.actorFor(fam.kidA), quest!.id);
    expect(await code(claimQuest(db, fam.actorFor(fam.kidB), quest!.id))).toBe("conflict");
    expect(await code(completeQuest(db, fam.actorFor(fam.kidB), quest!.id, now))).toBe("forbidden");
  });

  it("lets group members review each other but not themselves", async () => {
    const group = await makeGuild(db, "group");
    const roomie = await makeUser(db, "Roomie");
    const { member: r } = await joinGuild(db, roomie, group.guild.inviteCode);
    const roomieActor = group.actorFor(r);
    await createTemplate(db, group.parent, daily({ title: "Trash", assigneeIds: [r.id], requireApproval: true }));
    const now = at("2026-12-09");
    const [quest] = await getDayBoard(db, roomieActor, undefined, now);
    await completeQuest(db, roomieActor, quest!.id, now);
    expect(await listReviewQueue(db, roomieActor)).toHaveLength(0);
    expect(await code(reviewQuest(db, roomieActor, quest!.id, "approve"))).toBe("forbidden");
    await reviewQuest(db, group.parent, quest!.id, "approve");
  });

  it("keeps one-time quests on the board until done, and finished history through edits", async () => {
    const fam = await makeGuild(db);
    const kid = fam.actorFor(fam.kidA);
    await createTemplate(db, fam.parent, daily({ title: "Clean garage", scheduleType: "once", startDate: "2026-12-07", assigneeIds: [fam.kidA.id] }));
    const later = await getDayBoard(db, kid, undefined, at("2026-12-09"));
    expect(later).toHaveLength(0); // not generated for days it isn't scheduled
    const onDay = await getDayBoard(db, kid, "2026-12-07", at("2026-12-07"));
    expect(onDay).toHaveLength(1);
    const overdue = await getDayBoard(db, kid, undefined, at("2026-12-09"));
    expect(overdue[0]).toMatchObject({ title: "Clean garage", overdue: true });

    const t = await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id], requireApproval: false }));
    const now = at("2026-12-09");
    const bed = (await getDayBoard(db, kid, undefined, now)).find((q) => q.title === "Make bed")!;
    await completeQuest(db, kid, bed.id, now);
    await updateTemplate(db, fam.parent, t.id, daily({ title: "Make bed!", xp: 99, assigneeIds: [fam.kidA.id, fam.kidB.id] }), now);
    const after = await getDayBoard(db, fam.parent, undefined, now);
    expect(after.find((q) => q.assignee?.id === fam.kidA.id && q.templateId === t.id)).toMatchObject({ status: "approved", xp: 10 });
    expect(after.find((q) => q.assignee?.id === fam.kidB.id)).toMatchObject({ status: "todo", xp: 99 });

    await archiveTemplate(db, fam.parent, t.id, now);
    const archived = await getDayBoard(db, fam.parent, undefined, now);
    expect(archived.filter((q) => q.templateId === t.id).map((q) => q.status)).toEqual(["approved"]);
  });
});

describe("shop and ledger", () => {
  async function richKid() {
    const fam = await makeGuild(db);
    await adjustBalance(db, fam.parent, { memberId: fam.kidA.id, xp: 0, gold: 100, note: "Birthday" });
    return fam;
  }

  it("spends gold, honours stock and refunds declined requests", async () => {
    const fam = await richKid();
    const kid = fam.actorFor(fam.kidA);
    const icecream = await createReward(db, fam.parent, { title: "Ice cream", description: null, icon: "🍦", cost: 60, stock: 1, requiresApproval: true });
    expect(await code(createReward(db, kid, { title: "x", description: null, icon: "🎁", cost: 1, stock: null, requiresApproval: true }))).toBe("forbidden");

    const r = await purchaseReward(db, kid, icecream.id);
    expect(r.status).toBe("pending");
    expect((await getBalance(db, fam.kidA.id)).gold).toBe(40);
    expect(await code(purchaseReward(db, kid, icecream.id))).toBe("conflict"); // sold out

    expect(await code(resolveRedemption(db, kid, r.id, "fulfill"))).toBe("forbidden");
    await resolveRedemption(db, fam.parent, r.id, "decline");
    expect((await getBalance(db, fam.kidA.id)).gold).toBe(100);
    expect(await code(resolveRedemption(db, fam.parent, r.id, "fulfill"))).toBe("conflict");
    // Stock came back.
    await purchaseReward(db, kid, icecream.id);
  });

  it("refuses purchases the member can't afford", async () => {
    const fam = await makeGuild(db);
    const toy = await createReward(db, fam.parent, { title: "Toy", description: null, icon: "🧸", cost: 10, stock: null, requiresApproval: false });
    const err = await purchaseReward(db, fam.actorFor(fam.kidB), toy.id).catch((e) => e);
    expect(err).toBeInstanceOf(DomainError);
    expect(err.message).toBe("You need 10 more gold for that.");
  });

  it("fulfils instant rewards and records cash-out IOUs", async () => {
    const fam = await richKid();
    const kid = fam.actorFor(fam.kidA);
    const sticker = await createReward(db, fam.parent, { title: "Sticker", description: null, icon: "⭐", cost: 5, stock: null, requiresApproval: false });
    expect((await purchaseReward(db, kid, sticker.id)).status).toBe("fulfilled");

    expect(await code(cashOut(db, kid, 1))).toBe("invalid"); // cash-outs off
    const guild = { ...fam.guild, goldPerUnit: 20, currency: "USD" };
    const iou = await cashOut(db, { guild, member: fam.kidA }, 3);
    expect(iou).toMatchObject({ cost: 60, cashCents: 300, title: "Cash out $3.00", status: "pending" });
    expect((await getBalance(db, fam.kidA.id)).gold).toBe(35);
    expect(await outstandingCash(db, { guild, member: fam.parent.member })).toBe(300);
    await resolveRedemption(db, fam.parent, iou.id, "fulfill");
    expect(await outstandingCash(db, { guild, member: fam.parent.member })).toBe(0);
  });

  it("won't push a balance below zero", async () => {
    const fam = await makeGuild(db);
    expect(await code(adjustBalance(db, fam.parent, { memberId: fam.kidA.id, xp: 0, gold: -1, note: "Oops" }))).toBe("invalid");
  });
});

describe("weekly XP", () => {
  it("counts quest XP from Monday onwards", async () => {
    const { weekStart } = await import("../src");
    expect(weekStart("2026-12-10")).toBe("2026-12-07"); // Thursday → Monday
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday belongs to the week before
    const fam = await makeGuild(db);
    await createTemplate(db, fam.parent, daily({ assigneeIds: [fam.kidA.id], requireApproval: false, startDate: "2026-12-01" }));
    const kid = fam.actorFor(fam.kidA);
    for (const date of ["2026-12-06", "2026-12-07", "2026-12-10"]) {
      const [q] = await getDayBoard(db, kid, date, at(date));
      await completeQuest(db, kid, q!.id, at(date));
    }
    const stats = await getHeroStats(db, fam.parent, fam.kidA.id, at("2026-12-10"));
    expect(stats.weekXp).toBe(20); // Monday and Thursday, not last Sunday
    expect(stats.balance.xp).toBe(30);
  });
});

describe("built avatars", () => {
  it("saves a valid hero and refuses others' or broken ones", async () => {
    const { setMemberAvatar } = await import("../src");
    const { DEFAULT_RECIPE, encodeRecipe } = await import("@epicquest/shared");
    const fam = await makeGuild(db);
    const hero = encodeRecipe(DEFAULT_RECIPE);
    const kidA = fam.actorFor(fam.kidA);
    expect((await setMemberAvatar(db, kidA, fam.kidA.id, hero)).avatar).toBe(hero);
    expect((await setMemberAvatar(db, fam.parent, fam.kidB.id, hero)).avatar).toBe(hero);
    await expect(setMemberAvatar(db, kidA, fam.kidB.id, hero)).rejects.toThrow(/permission/);
    await expect(setMemberAvatar(db, kidA, fam.kidA.id, "r:broken")).rejects.toThrow(/couldn't be saved/);
  });
});
