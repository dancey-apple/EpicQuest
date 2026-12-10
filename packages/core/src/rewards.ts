import { and, asc, desc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { ledgerEntries, members, redemptions, rewards, type Db, type Member, type Redemption, type Reward } from "@epicquest/db";
import { cashOutSchema, rewardSchema, type RedemptionStatus, type RewardInput } from "@epicquest/shared";
import { isAdmin, requireAdmin, type Actor, type Executor, type Tx } from "./context";
import { conflict, forbidden, invalid, notFound } from "./errors";
import { getBalance } from "./ledger";

export async function listRewards(db: Executor, actor: Actor): Promise<Reward[]> {
  return db.query.rewards.findMany({
    where: and(eq(rewards.guildId, actor.guild.id), eq(rewards.active, true)),
    orderBy: [asc(rewards.cost), asc(rewards.title)],
  });
}

async function getReward(db: Executor, actor: Actor, rewardId: string): Promise<Reward> {
  const reward = await db.query.rewards.findFirst({
    where: and(eq(rewards.id, rewardId), eq(rewards.guildId, actor.guild.id), eq(rewards.active, true)),
  });
  if (!reward) throw notFound("That reward");
  return reward;
}

export async function getRewardForEdit(db: Executor, actor: Actor, rewardId: string): Promise<Reward> {
  requireAdmin(actor);
  return getReward(db, actor, rewardId);
}

export async function createReward(db: Db, actor: Actor, raw: RewardInput): Promise<Reward> {
  requireAdmin(actor);
  const input = rewardSchema.parse(raw);
  const [reward] = await db.insert(rewards).values({ guildId: actor.guild.id, ...input }).returning();
  return reward!;
}

export async function updateReward(db: Db, actor: Actor, rewardId: string, raw: RewardInput): Promise<Reward> {
  requireAdmin(actor);
  await getReward(db, actor, rewardId);
  const input = rewardSchema.parse(raw);
  const [reward] = await db.update(rewards).set(input).where(eq(rewards.id, rewardId)).returning();
  return reward!;
}

/** Takes a reward off the shelf. Past purchases keep their copy of its details. */
export async function archiveReward(db: Db, actor: Actor, rewardId: string): Promise<void> {
  requireAdmin(actor);
  await getReward(db, actor, rewardId);
  await db.update(rewards).set({ active: false }).where(eq(rewards.id, rewardId));
}

async function spend(tx: Tx, actor: Actor, cost: number, values: Omit<typeof redemptions.$inferInsert, "guildId" | "memberId" | "cost">) {
  const balance = await getBalance(tx, actor.member.id);
  if (balance.gold < cost) {
    throw invalid(`You need ${cost - balance.gold} more gold for that.`);
  }
  const [redemption] = await tx
    .insert(redemptions)
    .values({ guildId: actor.guild.id, memberId: actor.member.id, cost, ...values })
    .returning();
  await tx.insert(ledgerEntries).values({
    guildId: actor.guild.id,
    memberId: actor.member.id,
    kind: "redemption",
    gold: -cost,
    note: values.title,
    redemptionId: redemption!.id,
    createdById: actor.member.id,
  });
  return redemption!;
}

/**
 * Buys a reward with gold. The gold is taken right away; rewards that need a
 * grown-up to hand them over wait as "pending" until an officer fulfils or
 * declines them (declining refunds the gold).
 */
export async function purchaseReward(db: Db, actor: Actor, rewardId: string, now = new Date()): Promise<Redemption> {
  return db.transaction(async (tx) => {
    const reward = await getReward(tx, actor, rewardId);
    if (reward.stock !== null) {
      const taken = await tx
        .update(rewards)
        .set({ stock: sql`${rewards.stock} - 1` })
        .where(and(eq(rewards.id, reward.id), gt(rewards.stock, 0)))
        .returning({ id: rewards.id });
      if (taken.length === 0) throw conflict("That reward is sold out.");
    }
    const instant = !reward.requiresApproval;
    return spend(tx, actor, reward.cost, {
      rewardId: reward.id,
      kind: "reward",
      title: reward.title,
      icon: reward.icon,
      status: instant ? "fulfilled" : "pending",
      resolvedAt: instant ? now : null,
    });
  });
}

export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

/**
 * Trades gold for real money at the guild's exchange rate. The app never
 * moves money: this records an IOU that an officer marks as paid.
 */
export async function cashOut(db: Db, actor: Actor, units: number): Promise<Redemption> {
  const rate = actor.guild.goldPerUnit;
  if (!rate) throw invalid("Cash-outs are turned off in this guild.");
  const parsed = cashOutSchema.safeParse({ units });
  if (!parsed.success) throw invalid(parsed.error.issues[0]!.message, "units");
  const cashCents = parsed.data.units * 100;
  return db.transaction((tx) =>
    spend(tx, actor, parsed.data.units * rate, {
      kind: "cashout",
      title: `Cash out ${formatMoney(cashCents, actor.guild.currency)}`,
      icon: "💵",
      cashCents,
      currency: actor.guild.currency,
      status: "pending",
    }),
  );
}

export interface RedemptionView extends Redemption {
  member: Pick<Member, "id" | "displayName" | "avatar" | "color">;
}

/** Officers see the whole guild's requests; everyone else sees their own. */
export async function listRedemptions(
  db: Executor,
  actor: Actor,
  { status, mineOnly = false, limit = 50 }: { status?: RedemptionStatus; mineOnly?: boolean; limit?: number } = {},
): Promise<RedemptionView[]> {
  const conditions = [eq(redemptions.guildId, actor.guild.id)];
  if (mineOnly || !isAdmin(actor)) conditions.push(eq(redemptions.memberId, actor.member.id));
  if (status) conditions.push(eq(redemptions.status, status));
  const rows = await db
    .select({
      redemption: redemptions,
      member: { id: members.id, displayName: members.displayName, avatar: members.avatar, color: members.color },
    })
    .from(redemptions)
    .innerJoin(members, eq(redemptions.memberId, members.id))
    .where(and(...conditions))
    .orderBy(status === "pending" ? asc(redemptions.createdAt) : desc(redemptions.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r.redemption, member: r.member }));
}

export type RedemptionDecision = "fulfill" | "decline" | "cancel";

/**
 * Settles a pending request. Officers fulfil (hand over, or pay the IOU) or
 * decline it; the member who asked can cancel. Declining or cancelling
 * refunds the gold and puts limited stock back.
 */
export async function resolveRedemption(
  db: Db,
  actor: Actor,
  redemptionId: string,
  decision: RedemptionDecision,
  now = new Date(),
): Promise<void> {
  await db.transaction(async (tx) => {
    const redemption = await tx.query.redemptions.findFirst({
      where: and(eq(redemptions.id, redemptionId), eq(redemptions.guildId, actor.guild.id)),
    });
    if (!redemption) throw notFound("That request");
    if (decision === "cancel") {
      if (redemption.memberId !== actor.member.id) throw forbidden();
    } else {
      requireAdmin(actor);
    }

    const status = decision === "fulfill" ? "fulfilled" : "declined";
    const updated = await tx
      .update(redemptions)
      .set({ status, resolvedById: actor.member.id, resolvedAt: now })
      .where(and(eq(redemptions.id, redemption.id), eq(redemptions.status, "pending")))
      .returning();
    if (updated.length === 0) throw conflict("That request was already settled.");

    if (status === "declined") {
      await tx.insert(ledgerEntries).values({
        guildId: redemption.guildId,
        memberId: redemption.memberId,
        kind: "refund",
        gold: redemption.cost,
        note: `Refund: ${redemption.title}`,
        redemptionId: redemption.id,
        createdById: actor.member.id,
      });
      if (redemption.rewardId) {
        await tx
          .update(rewards)
          .set({ stock: sql`${rewards.stock} + 1` })
          .where(and(eq(rewards.id, redemption.rewardId), isNotNull(rewards.stock)));
      }
    }
  });
}

/** What the guild still owes in unpaid cash-outs, in cents. */
export async function outstandingCash(db: Executor, actor: Actor): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${redemptions.cashCents}), 0)` })
    .from(redemptions)
    .where(
      and(
        eq(redemptions.guildId, actor.guild.id),
        eq(redemptions.kind, "cashout"),
        eq(redemptions.status, "pending"),
      ),
    );
  return Number(row?.total ?? 0);
}
