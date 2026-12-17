import { and, desc, eq, gte, sql } from "drizzle-orm";
import { ledgerEntries, questInstances, type Db, type LedgerEntry, type Member } from "@epicquest/db";
import {
  addDays,
  adjustmentSchema,
  levelProgress,
  titleForLevel,
  todayIn,
  weekdayOf,
  type DateString,
  type LevelProgress,
} from "@epicquest/shared";
import type { z } from "zod";
import { isAdmin, requireAdmin, type Actor, type Executor } from "./context";
import { forbidden, invalid } from "./errors";
import { getMember } from "./guilds";

export interface Balance {
  xp: number;
  gold: number;
}

export async function getBalance(db: Executor, memberId: string): Promise<Balance> {
  const [row] = await db
    .select({
      xp: sql<number>`coalesce(sum(${ledgerEntries.xp}), 0)`,
      gold: sql<number>`coalesce(sum(${ledgerEntries.gold}), 0)`,
    })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.memberId, memberId));
  return { xp: Number(row?.xp ?? 0), gold: Number(row?.gold ?? 0) };
}

export async function getGuildBalances(db: Executor, guildId: string): Promise<Map<string, Balance>> {
  const rows = await db
    .select({
      memberId: ledgerEntries.memberId,
      xp: sql<number>`coalesce(sum(${ledgerEntries.xp}), 0)`,
      gold: sql<number>`coalesce(sum(${ledgerEntries.gold}), 0)`,
    })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.guildId, guildId))
    .groupBy(ledgerEntries.memberId);
  return new Map(rows.map((r) => [r.memberId, { xp: Number(r.xp), gold: Number(r.gold) }]));
}

export async function listLedger(db: Executor, actor: Actor, memberId: string, limit = 25): Promise<LedgerEntry[]> {
  if (memberId !== actor.member.id && !isAdmin(actor)) throw forbidden();
  await getMember(db, actor, memberId);
  return db.query.ledgerEntries.findMany({
    where: eq(ledgerEntries.memberId, memberId),
    orderBy: [desc(ledgerEntries.createdAt)],
    limit,
  });
}

/**
 * Days in a row, ending today or yesterday, on which the member had at least
 * one quest approved. A streak isn't broken until a whole day is missed.
 */
export async function getStreak(db: Executor, member: Member, timeZone: string, now = new Date()): Promise<number> {
  const rows = await db
    .selectDistinct({ date: questInstances.date })
    .from(questInstances)
    .where(and(eq(questInstances.assigneeId, member.id), eq(questInstances.status, "approved")))
    .orderBy(desc(questInstances.date))
    .limit(400);
  const dates = new Set(rows.map((r) => r.date));
  const today = todayIn(timeZone, now);
  let day = dates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dates.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export interface HeroStats {
  member: Member;
  balance: Balance;
  progress: LevelProgress;
  title: string;
  questsCompleted: number;
  streak: number;
  /** XP from quests dated this week (Monday to Sunday, in the guild's time zone). */
  weekXp: number;
}

/** The Monday on or before a date. */
export function weekStart(date: DateString): DateString {
  return addDays(date, -((weekdayOf(date) + 6) % 7));
}

/** XP a member earned from quests dated on or after a day. */
export async function getQuestXpSince(db: Executor, memberId: string, since: DateString): Promise<number> {
  const [row] = await db
    .select({ xp: sql<number>`coalesce(sum(${ledgerEntries.xp}), 0)` })
    .from(ledgerEntries)
    .innerJoin(questInstances, eq(ledgerEntries.questInstanceId, questInstances.id))
    .where(and(eq(ledgerEntries.memberId, memberId), eq(ledgerEntries.kind, "quest"), gte(questInstances.date, since)));
  return Number(row?.xp ?? 0);
}

export async function getHeroStats(db: Executor, actor: Actor, memberId: string, now = new Date()): Promise<HeroStats> {
  const member = await getMember(db, actor, memberId);
  const balance = await getBalance(db, member.id);
  const [done] = await db
    .select({ count: sql<number>`count(*)` })
    .from(questInstances)
    .where(and(eq(questInstances.assigneeId, member.id), eq(questInstances.status, "approved")));
  const progress = levelProgress(balance.xp);
  return {
    member,
    balance,
    progress,
    title: titleForLevel(progress.level),
    questsCompleted: Number(done?.count ?? 0),
    streak: await getStreak(db, member, actor.guild.timeZone, now),
    weekXp: await getQuestXpSince(db, member.id, weekStart(todayIn(actor.guild.timeZone, now))),
  };
}

/** A manual correction or bonus from an admin. Gold can't be pushed below zero. */
export async function adjustBalance(
  db: Db,
  actor: Actor,
  raw: z.input<typeof adjustmentSchema>,
): Promise<LedgerEntry> {
  requireAdmin(actor);
  const input = adjustmentSchema.parse(raw);
  return db.transaction(async (tx) => {
    const member = await getMember(tx, actor, input.memberId);
    if (member.archivedAt) throw invalid("That member was removed from the guild.");
    const balance = await getBalance(tx, member.id);
    if (balance.gold + input.gold < 0) throw invalid(`${member.displayName} only has ${balance.gold} gold.`, "gold");
    if (balance.xp + input.xp < 0) throw invalid(`${member.displayName} only has ${balance.xp} XP.`, "xp");
    const [entry] = await tx
      .insert(ledgerEntries)
      .values({
        guildId: actor.guild.id,
        memberId: member.id,
        kind: "adjustment",
        xp: input.xp,
        gold: input.gold,
        note: input.note,
        createdById: actor.member.id,
      })
      .returning();
    return entry!;
  });
}
