import { and, asc, eq, gte, inArray, isNull, lt, or } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import {
  ledgerEntries,
  members,
  questInstances,
  questProofs,
  questTemplates,
  type Db,
  type Guild,
  type Member,
  type QuestInstance,
  type QuestTemplate,
} from "@epicquest/db";
import {
  levelForXp,
  maskToWeekdays,
  occurrenceIndex,
  occursOn,
  questTemplateSchema,
  todayIn,
  weekdaysToMask,
  type AssignmentMode,
  type DateString,
  type QuestStatus,
  type QuestTemplateInput,
  type Schedule,
  type TimeOfDay,
} from "@epicquest/shared";
import type { z } from "zod";
import { isAdmin, requireAdmin, type Actor, type Executor, type Tx } from "./context";
import { conflict, forbidden, invalid, notFound } from "./errors";
import { getBalance } from "./ledger";
import { listMembers } from "./guilds";

export function templateSchedule(t: QuestTemplate): Schedule {
  return {
    type: t.scheduleType,
    weekdays: maskToWeekdays(t.weekdays),
    startDate: t.startDate,
    endDate: t.endDate,
  };
}

export function guildToday(guild: Guild, now = new Date()): DateString {
  return todayIn(guild.timeZone, now);
}

// ─── Templates ──────────────────────────────────────────────────────────────

async function validateAssignees(db: Executor, guildId: string, ids: string[]): Promise<string[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const found = await db.query.members.findMany({
    where: and(eq(members.guildId, guildId), inArray(members.id, unique), isNull(members.archivedAt)),
  });
  if (found.length !== unique.length) throw invalid("Some of those members aren't in this guild.", "assigneeIds");
  return unique;
}

function templateValues(input: QuestTemplateInput, assigneeIds: string[]) {
  return {
    title: input.title,
    description: input.description,
    icon: input.icon,
    xp: input.xp,
    gold: input.gold,
    scheduleType: input.scheduleType,
    weekdays: input.scheduleType === "weekly" ? weekdaysToMask(input.weekdays) : 0,
    startDate: input.startDate,
    endDate: input.scheduleType === "once" ? null : input.endDate,
    timeOfDay: input.timeOfDay,
    assignmentMode: input.assignmentMode,
    assigneeIds: input.assignmentMode === "open" ? [] : assigneeIds,
    requireApproval: input.requireApproval,
    requirePhoto: input.requirePhoto,
  };
}

export async function createTemplate(
  db: Db,
  actor: Actor,
  raw: z.input<typeof questTemplateSchema>,
): Promise<QuestTemplate> {
  requireAdmin(actor);
  const input = questTemplateSchema.parse(raw);
  const assigneeIds = await validateAssignees(db, actor.guild.id, input.assigneeIds);
  const [template] = await db
    .insert(questTemplates)
    .values({ guildId: actor.guild.id, createdById: actor.member.id, ...templateValues(input, assigneeIds) })
    .returning();
  return template!;
}

async function getTemplate(db: Executor, actor: Actor, templateId: string): Promise<QuestTemplate> {
  const template = await db.query.questTemplates.findFirst({
    where: and(eq(questTemplates.id, templateId), eq(questTemplates.guildId, actor.guild.id)),
  });
  if (!template) throw notFound("That quest");
  return template;
}

/**
 * Drops today's and future copies nobody has turned in yet, so they're
 * regenerated from the changed template. Finished history is kept.
 */
async function resetUpcoming(db: Executor, actor: Actor, templateId: string, now: Date): Promise<void> {
  await db
    .delete(questInstances)
    .where(
      and(
        eq(questInstances.templateId, templateId),
        eq(questInstances.status, "todo"),
        gte(questInstances.date, guildToday(actor.guild, now)),
      ),
    );
}

export async function updateTemplate(
  db: Db,
  actor: Actor,
  templateId: string,
  raw: z.input<typeof questTemplateSchema>,
  now = new Date(),
): Promise<QuestTemplate> {
  requireAdmin(actor);
  const input = questTemplateSchema.parse(raw);
  await getTemplate(db, actor, templateId);
  const assigneeIds = await validateAssignees(db, actor.guild.id, input.assigneeIds);
  return db.transaction(async (tx) => {
    const [template] = await tx
      .update(questTemplates)
      .set(templateValues(input, assigneeIds))
      .where(eq(questTemplates.id, templateId))
      .returning();
    await resetUpcoming(tx, actor, templateId, now);
    return template!;
  });
}

export async function archiveTemplate(db: Db, actor: Actor, templateId: string, now = new Date()): Promise<void> {
  requireAdmin(actor);
  await getTemplate(db, actor, templateId);
  await db.transaction(async (tx) => {
    await tx.update(questTemplates).set({ active: false }).where(eq(questTemplates.id, templateId));
    await resetUpcoming(tx, actor, templateId, now);
  });
}

export async function listTemplates(db: Executor, actor: Actor): Promise<QuestTemplate[]> {
  return db.query.questTemplates.findMany({
    where: and(eq(questTemplates.guildId, actor.guild.id), eq(questTemplates.active, true)),
    orderBy: [asc(questTemplates.timeOfDay), asc(questTemplates.title)],
  });
}

export async function getTemplateForEdit(db: Executor, actor: Actor, templateId: string): Promise<QuestTemplate> {
  requireAdmin(actor);
  const template = await getTemplate(db, actor, templateId);
  if (!template.active) throw notFound("That quest");
  return template;
}

// ─── Daily copies ───────────────────────────────────────────────────────────

/**
 * Makes sure every quest scheduled on `date` has its copies. Safe to call on
 * every page view: existing copies are left alone, and nothing needs a cron
 * job, which keeps self-hosting simple.
 */
export async function ensureInstances(db: Executor, guild: Guild, date: DateString): Promise<void> {
  const templates = await db.query.questTemplates.findMany({
    where: and(eq(questTemplates.guildId, guild.id), eq(questTemplates.active, true)),
  });
  const due = templates.filter((t) => occursOn(templateSchedule(t), date));
  if (due.length === 0) return;

  const activeIds = new Set((await listMembers(db, guild.id)).map((m) => m.id));
  const rows: Array<typeof questInstances.$inferInsert> = [];
  for (const t of due) {
    const base = {
      guildId: guild.id,
      templateId: t.id,
      date,
      xp: t.xp,
      gold: t.gold,
      requireApproval: t.requireApproval ?? guild.requireApproval,
    };
    const assignees = t.assigneeIds.filter((id) => activeIds.has(id));
    switch (t.assignmentMode) {
      case "assigned":
        for (const id of assignees) rows.push({ ...base, slot: id, assigneeId: id });
        break;
      case "rotating": {
        if (assignees.length === 0) break;
        const turn = occurrenceIndex(templateSchedule(t), date) % assignees.length;
        rows.push({ ...base, slot: "", assigneeId: assignees[turn]! });
        break;
      }
      case "open":
        rows.push({ ...base, slot: "", assigneeId: null });
        break;
    }
  }
  if (rows.length > 0) await db.insert(questInstances).values(rows).onConflictDoNothing();
}

export interface MemberSummary {
  id: string;
  displayName: string;
  avatar: string;
  color: string;
  role: Member["role"];
}

export interface QuestView {
  id: string;
  templateId: string;
  date: DateString;
  title: string;
  description: string | null;
  icon: string;
  timeOfDay: TimeOfDay;
  assignmentMode: AssignmentMode;
  xp: number;
  gold: number;
  status: QuestStatus;
  requireApproval: boolean;
  /** Turning it in for approval needs a photo. */
  requirePhoto: boolean;
  /** A photo was sent with it. */
  hasProof: boolean;
  assignee: MemberSummary | null;
  completedById: string | null;
  completedAt: Date | null;
  reviewNote: string | null;
  /** A one-time quest from an earlier day that still isn't done. */
  overdue: boolean;
}

const assignee = alias(members, "assignee");

function summarize(m: Member | null): MemberSummary | null {
  return m ? { id: m.id, displayName: m.displayName, avatar: m.avatar, color: m.color, role: m.role } : null;
}

async function queryViews(db: Executor, where: ReturnType<typeof and>, today: DateString): Promise<QuestView[]> {
  const rows = await db
    .select({ instance: questInstances, template: questTemplates, assignee, proofId: questProofs.id })
    .from(questInstances)
    .innerJoin(questTemplates, eq(questInstances.templateId, questTemplates.id))
    .leftJoin(assignee, eq(questInstances.assigneeId, assignee.id))
    .leftJoin(questProofs, eq(questProofs.instanceId, questInstances.id))
    .where(where)
    .orderBy(asc(questInstances.date), asc(questTemplates.title));
  return rows.map(({ instance: i, template: t, assignee: a, proofId }) => ({
    id: i.id,
    templateId: t.id,
    date: i.date,
    title: t.title,
    description: t.description,
    icon: t.icon,
    timeOfDay: t.timeOfDay,
    assignmentMode: t.assignmentMode,
    xp: i.xp,
    gold: i.gold,
    status: i.status,
    requireApproval: i.requireApproval,
    requirePhoto: t.requirePhoto,
    hasProof: proofId !== null,
    assignee: summarize(a),
    completedById: i.completedById,
    completedAt: i.completedAt,
    reviewNote: i.reviewNote,
    overdue: i.date < today && i.status === "todo",
  }));
}

/**
 * Everything on the guild's board for a day: that day's quests plus any
 * one-time quests from earlier days that are still waiting to be done.
 */
export async function getDayBoard(db: Executor, actor: Actor, date?: DateString, now = new Date()): Promise<QuestView[]> {
  const today = guildToday(actor.guild, now);
  const day = date ?? today;
  await ensureInstances(db, actor.guild, day);
  return queryViews(
    db,
    and(
      eq(questInstances.guildId, actor.guild.id),
      or(
        eq(questInstances.date, day),
        and(
          lt(questInstances.date, day),
          eq(questInstances.status, "todo"),
          eq(questTemplates.scheduleType, "once"),
          eq(questTemplates.active, true),
        ),
      ),
    ),
    today,
  );
}

/** The quests on a member's own list: theirs, plus open ones nobody has claimed. */
export function questsFor(board: QuestView[], memberId: string): { mine: QuestView[]; open: QuestView[] } {
  return {
    mine: board.filter((q) => q.assignee?.id === memberId),
    open: board.filter((q) => q.assignmentMode === "open" && !q.assignee && q.status === "todo"),
  };
}

async function getInstance(db: Executor, actor: Actor, instanceId: string): Promise<QuestInstance> {
  const instance = await db.query.questInstances.findFirst({
    where: and(eq(questInstances.id, instanceId), eq(questInstances.guildId, actor.guild.id)),
  });
  if (!instance) throw notFound("That quest");
  return instance;
}

async function getAssignmentMode(db: Executor, instance: QuestInstance): Promise<AssignmentMode> {
  const t = await db.query.questTemplates.findFirst({ where: eq(questTemplates.id, instance.templateId) });
  return t?.assignmentMode ?? "assigned";
}

export async function claimQuest(db: Db, actor: Actor, instanceId: string): Promise<void> {
  const instance = await getInstance(db, actor, instanceId);
  if ((await getAssignmentMode(db, instance)) !== "open") throw invalid("Only open quests can be claimed.");
  const claimed = await db
    .update(questInstances)
    .set({ assigneeId: actor.member.id })
    .where(and(eq(questInstances.id, instance.id), isNull(questInstances.assigneeId), eq(questInstances.status, "todo")))
    .returning({ id: questInstances.id });
  if (claimed.length === 0) throw conflict("Someone already claimed that quest.");
}

export async function unclaimQuest(db: Db, actor: Actor, instanceId: string): Promise<void> {
  const instance = await getInstance(db, actor, instanceId);
  if ((await getAssignmentMode(db, instance)) !== "open") throw invalid("Only open quests can be dropped.");
  if (instance.assigneeId !== actor.member.id && !isAdmin(actor)) throw forbidden();
  if (instance.status !== "todo") throw conflict("That quest was already turned in.");
  await db.update(questInstances).set({ assigneeId: null }).where(eq(questInstances.id, instance.id));
}

export interface LevelUp {
  from: number;
  to: number;
}

export interface CompletionResult {
  status: "submitted" | "approved";
  xp: number;
  gold: number;
  levelUp: LevelUp | null;
}

async function award(tx: Tx, actor: Actor, instance: QuestInstance, memberId: string, title: string): Promise<LevelUp | null> {
  const before = await getBalance(tx, memberId);
  await tx.insert(ledgerEntries).values({
    guildId: instance.guildId,
    memberId,
    kind: "quest",
    xp: instance.xp,
    gold: instance.gold,
    note: title,
    questInstanceId: instance.id,
    createdById: actor.member.id,
  });
  const from = levelForXp(before.xp);
  const to = levelForXp(before.xp + instance.xp);
  return to > from ? { from, to } : null;
}

async function templateTitle(db: Executor, instance: QuestInstance): Promise<string> {
  const t = await db.query.questTemplates.findFirst({ where: eq(questTemplates.id, instance.templateId) });
  return t?.title ?? "Quest";
}

/**
 * Marks a quest done. It's paid out straight away unless it needs approval.
 * Officers' own work never waits for approval, and an officer can mark a
 * quest done for someone else, which also pays out straight away.
 */
export async function completeQuest(
  db: Db,
  actor: Actor,
  instanceId: string,
  now = new Date(),
  photo?: ProofPhoto,
): Promise<CompletionResult> {
  const checkedPhoto = photo ? validatePhoto(photo) : undefined;
  return db.transaction(async (tx) => {
    const instance = await getInstance(tx, actor, instanceId);
    if (instance.status !== "todo") throw conflict("That quest was already turned in.");
    if (instance.date > guildToday(actor.guild, now)) throw invalid("That quest isn't due yet.");

    let assigneeId = instance.assigneeId;
    if (!assigneeId) {
      // Completing an unclaimed open quest claims it.
      if ((await getAssignmentMode(tx, instance)) !== "open") throw invalid("That quest has nobody assigned.");
      assigneeId = actor.member.id;
    } else if (assigneeId !== actor.member.id && !isAdmin(actor)) {
      throw forbidden("That quest belongs to someone else.");
    }

    const approveNow = !instance.requireApproval || isAdmin(actor);
    if (!approveNow) {
      const template = await tx.query.questTemplates.findFirst({ where: eq(questTemplates.id, instance.templateId) });
      if (template?.requirePhoto && !checkedPhoto) throw invalid("This quest needs a photo. Snap one to show it's done!", "photo");
    }
    const updated = await tx
      .update(questInstances)
      .set({
        assigneeId,
        status: approveNow ? "approved" : "submitted",
        completedById: actor.member.id,
        completedAt: now,
        reviewedById: approveNow ? actor.member.id : null,
        reviewedAt: approveNow ? now : null,
        reviewNote: null,
      })
      .where(and(eq(questInstances.id, instance.id), eq(questInstances.status, "todo")))
      .returning();
    if (updated.length === 0) throw conflict("That quest was already turned in.");

    // A photo only matters when someone is going to look at it.
    if (checkedPhoto && !approveNow) {
      await tx.delete(questProofs).where(eq(questProofs.instanceId, instance.id));
      await tx.insert(questProofs).values({ guildId: instance.guildId, instanceId: instance.id, ...checkedPhoto, createdAt: now });
    }

    const levelUp = approveNow ? await award(tx, actor, instance, assigneeId, await templateTitle(tx, instance)) : null;
    return { status: approveNow ? "approved" : "submitted", xp: instance.xp, gold: instance.gold, levelUp };
  });
}

/** Takes back a quest that's waiting for approval. */
export async function withdrawQuest(db: Db, actor: Actor, instanceId: string): Promise<void> {
  const instance = await getInstance(db, actor, instanceId);
  if (instance.status !== "submitted") throw conflict("That quest isn't waiting for approval.");
  if (instance.assigneeId !== actor.member.id && !isAdmin(actor)) throw forbidden();
  await db.transaction(async (tx) => {
    await tx
      .update(questInstances)
      .set({ status: "todo", completedById: null, completedAt: null })
      .where(and(eq(questInstances.id, instance.id), eq(questInstances.status, "submitted")));
    await tx.delete(questProofs).where(eq(questProofs.instanceId, instance.id));
  });
}

/**
 * Officers review anyone's work. In group guilds, adventurers can also review
 * each other, but never their own work.
 */
export function canReview(actor: Actor, instance: Pick<QuestInstance, "assigneeId" | "completedById">): boolean {
  if (isAdmin(actor)) return true;
  if (actor.guild.type !== "group" || actor.member.role !== "member") return false;
  return instance.assigneeId !== actor.member.id && instance.completedById !== actor.member.id;
}

export type ReviewDecision = "approve" | "reject";

export async function reviewQuest(
  db: Db,
  actor: Actor,
  instanceId: string,
  decision: ReviewDecision,
  note?: string,
  now = new Date(),
): Promise<{ levelUp: LevelUp | null }> {
  return db.transaction(async (tx) => {
    const instance = await getInstance(tx, actor, instanceId);
    if (!canReview(actor, instance)) throw forbidden("You can't review this quest.");
    if (instance.status !== "submitted") throw conflict("That quest isn't waiting for approval.");
    if (!instance.assigneeId) throw invalid("That quest has nobody assigned.");

    if (decision === "reject") {
      await tx
        .update(questInstances)
        .set({
          status: "todo",
          completedById: null,
          completedAt: null,
          reviewedById: actor.member.id,
          reviewedAt: now,
          reviewNote: note?.trim().slice(0, 200) || "Not quite done yet. Give it another go!",
        })
        .where(eq(questInstances.id, instance.id));
      // They'll send a new photo with the next try.
      await tx.delete(questProofs).where(eq(questProofs.instanceId, instance.id));
      return { levelUp: null };
    }

    const updated = await tx
      .update(questInstances)
      .set({ status: "approved", reviewedById: actor.member.id, reviewedAt: now, reviewNote: null })
      .where(and(eq(questInstances.id, instance.id), eq(questInstances.status, "submitted")))
      .returning();
    if (updated.length === 0) throw conflict("That quest was already reviewed.");
    await purgeOldProofs(tx, actor.guild.id, now);
    return { levelUp: await award(tx, actor, instance, instance.assigneeId, await templateTitle(tx, instance)) };
  });
}

/** Quests waiting for approval that this actor may review, oldest first. */
export async function listReviewQueue(db: Executor, actor: Actor, now = new Date()): Promise<QuestView[]> {
  const views = await queryViews(
    db,
    and(eq(questInstances.guildId, actor.guild.id), eq(questInstances.status, "submitted")),
    guildToday(actor.guild, now),
  );
  return views.filter((v) => canReview(actor, { assigneeId: v.assignee?.id ?? null, completedById: v.completedById }));
}

export async function countReviewQueue(db: Executor, actor: Actor): Promise<number> {
  if (!isAdmin(actor) && actor.guild.type !== "group") return 0;
  return (await listReviewQueue(db, actor)).length;
}

/** Recent finished quests for a member, newest first. */
export async function listCompleted(db: Executor, actor: Actor, memberId: string, limit = 20): Promise<QuestView[]> {
  const views = await queryViews(
    db,
    and(
      eq(questInstances.guildId, actor.guild.id),
      eq(questInstances.assigneeId, memberId),
      eq(questInstances.status, "approved"),
    ),
    guildToday(actor.guild),
  );
  return views
    .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))
    .slice(0, limit);
}

// ─── Photo proof ────────────────────────────────────────────────────────────

/** Photos are resized in the browser first, so this is generous. */
export const PROOF_MAX_BYTES = 1_500_000;
/** How long photos are kept after they're sent. */
export const PROOF_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export interface ProofPhoto {
  mimeType: string;
  data: Buffer;
}

const SIGNATURES: Array<{ mimeType: string; matches: (b: Buffer) => boolean }> = [
  { mimeType: "image/jpeg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mimeType: "image/png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mimeType: "image/webp", matches: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
];

/** Checks the bytes really are a JPEG, PNG or WebP, whatever the upload claimed. */
function validatePhoto(photo: ProofPhoto): ProofPhoto {
  if (photo.data.length === 0) throw invalid("That photo is empty. Try taking it again.", "photo");
  if (photo.data.length > PROOF_MAX_BYTES) throw invalid("That photo is too big. Try a smaller one.", "photo");
  const kind = SIGNATURES.find((s) => s.matches(photo.data));
  if (!kind) throw invalid("Photos must be JPEG, PNG or WebP images.", "photo");
  return { mimeType: kind.mimeType, data: photo.data };
}

/** Deletes a guild's photos older than the retention window. */
export async function purgeOldProofs(db: Executor, guildId: string, now = new Date()): Promise<void> {
  await db
    .delete(questProofs)
    .where(and(eq(questProofs.guildId, guildId), lt(questProofs.createdAt, new Date(now.getTime() - PROOF_RETENTION_MS))));
}

/**
 * The photo sent with a quest. Visible to the person who did it and to
 * anyone who could review it; never outside the guild.
 */
export async function getProof(db: Executor, actor: Actor, instanceId: string): Promise<ProofPhoto> {
  const instance = await getInstance(db, actor, instanceId);
  const allowed =
    isAdmin(actor) ||
    instance.assigneeId === actor.member.id ||
    instance.completedById === actor.member.id ||
    canReview(actor, instance);
  if (!allowed) throw forbidden();
  const proof = await db.query.questProofs.findFirst({ where: eq(questProofs.instanceId, instance.id) });
  if (!proof) throw notFound("That photo");
  return { mimeType: proof.mimeType, data: proof.data };
}
