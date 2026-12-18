"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addYoungMember,
  adjustBalance,
  archiveMember,
  archiveReward,
  archiveTemplate,
  createReward,
  createTemplate,
  deleteGuild,
  regenerateInviteCode,
  resolveRedemption,
  reviewQuest,
  setMemberAvatar,
  setMemberPin,
  setMemberRole,
  transferOwnership,
  updateGuildSettings,
  updateMemberProfile,
  updateReward,
  updateTemplate,
  type RedemptionDecision,
  type ReviewDecision,
} from "@epicquest/core";
import type { AgeBand, QuestTemplateInput, RewardInput } from "@epicquest/shared";
import { attempt, attemptForm, type ActionResult, type FormState } from "@/server/actions";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { bool, int, list, optionalInt, str, triState } from "@/lib/form";

function refresh() {
  revalidatePath("/", "layout");
}

// ─── Approvals ──────────────────────────────────────────────────────────────

export async function reviewQuestAction(
  id: string,
  decision: ReviewDecision,
  note?: string,
): Promise<ActionResult<{ levelUp: { from: number; to: number } | null }>> {
  const actor = await requireActor();
  const result = await attempt(() => reviewQuest(getDb(), actor, id, decision, note));
  refresh();
  return result;
}

export async function resolveRequestAction(id: string, decision: Exclude<RedemptionDecision, "cancel">): Promise<ActionResult<void>> {
  const actor = await requireActor();
  const result = await attempt(() => resolveRedemption(getDb(), actor, id, decision));
  refresh();
  return result;
}

// ─── Quests ─────────────────────────────────────────────────────────────────

function questInput(form: FormData) {
  return {
    title: str(form, "title"),
    description: str(form, "description"),
    icon: str(form, "icon"),
    xp: int(form, "xp"),
    gold: int(form, "gold"),
    scheduleType: str(form, "scheduleType") as QuestTemplateInput["scheduleType"],
    weekdays: list(form, "weekdays").map(Number),
    startDate: str(form, "startDate"),
    endDate: str(form, "endDate") || null,
    timeOfDay: str(form, "timeOfDay") as QuestTemplateInput["timeOfDay"],
    assignmentMode: str(form, "assignmentMode") as QuestTemplateInput["assignmentMode"],
    assigneeIds: list(form, "assigneeIds"),
    requireApproval: triState(form, "requireApproval"),
  };
}

export async function createQuestAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => createTemplate(getDb(), actor, questInput(form)));
  if (!result.ok) return result;
  refresh();
  redirect("/guild/quests?created=1");
}

export async function updateQuestAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => updateTemplate(getDb(), actor, id, questInput(form)));
  if (!result.ok) return result;
  refresh();
  redirect("/guild/quests?saved=1");
}

export async function archiveQuestAction(id: string): Promise<void> {
  const actor = await requireActor();
  await archiveTemplate(getDb(), actor, id);
  refresh();
  redirect("/guild/quests?removed=1");
}

// ─── Rewards ────────────────────────────────────────────────────────────────

function rewardInput(form: FormData): RewardInput {
  return {
    title: str(form, "title"),
    description: str(form, "description") || null,
    icon: str(form, "icon"),
    cost: int(form, "cost"),
    stock: optionalInt(form, "stock"),
    requiresApproval: bool(form, "requiresApproval"),
  };
}

export async function createRewardAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => createReward(getDb(), actor, rewardInput(form)));
  if (!result.ok) return result;
  refresh();
  redirect("/guild/rewards?created=1");
}

export async function updateRewardAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => updateReward(getDb(), actor, id, rewardInput(form)));
  if (!result.ok) return result;
  refresh();
  redirect("/guild/rewards?saved=1");
}

export async function archiveRewardAction(id: string): Promise<void> {
  const actor = await requireActor();
  await archiveReward(getDb(), actor, id);
  refresh();
  redirect("/guild/rewards?removed=1");
}

// ─── Members ────────────────────────────────────────────────────────────────

export async function addYoungMemberAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const name = str(form, "displayName").trim();
  const result = await attemptForm(
    () =>
      addYoungMember(getDb(), actor, {
        displayName: name,
        avatar: str(form, "avatar"),
        color: str(form, "color"),
        ageBand: str(form, "ageBand") as AgeBand,
        pin: str(form, "pin") || undefined,
      }),
    `${name} joined the guild!`,
  );
  refresh();
  return result;
}

export async function regenerateInviteAction(): Promise<void> {
  const actor = await requireActor();
  await regenerateInviteCode(getDb(), actor);
  refresh();
}

export async function updateMemberAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(
    () =>
      updateMemberProfile(getDb(), actor, id, {
        displayName: str(form, "displayName"),
        avatar: str(form, "avatar") || undefined,
        color: str(form, "color"),
        ageBand: (str(form, "ageBand") || null) as AgeBand | null,
      }),
    "Saved.",
  );
  refresh();
  return result;
}

export async function setMemberPinAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const clear = str(form, "intent") === "clear";
  const result = await attemptForm(
    () => setMemberPin(getDb(), actor, id, clear ? null : str(form, "pin")),
    clear ? "PIN removed." : "PIN saved.",
  );
  refresh();
  return result;
}

export async function adjustBalanceAction(id: string, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(
    () =>
      adjustBalance(getDb(), actor, {
        memberId: id,
        xp: optionalInt(form, "xp") ?? 0,
        gold: optionalInt(form, "gold") ?? 0,
        note: str(form, "note"),
      }),
    "Balance updated.",
  );
  refresh();
  return result;
}

export async function setRoleAction(id: string, form: FormData): Promise<void> {
  const actor = await requireActor();
  await setMemberRole(getDb(), actor, id, str(form, "role") === "admin" ? "admin" : "member");
  refresh();
}

export async function removeMemberAction(id: string): Promise<void> {
  const actor = await requireActor();
  await archiveMember(getDb(), actor, id);
  refresh();
  redirect("/guild/members?removed=1");
}

export async function transferOwnershipAction(id: string): Promise<void> {
  const actor = await requireActor();
  await transferOwnership(getDb(), actor, id);
  refresh();
  redirect(`/guild/members/${id}?master=1`);
}

// ─── Settings ───────────────────────────────────────────────────────────────

export async function updateSettingsAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(
    () =>
      updateGuildSettings(getDb(), actor, {
        name: str(form, "name"),
        timeZone: str(form, "timeZone"),
        requireApproval: bool(form, "requireApproval"),
        goldPerUnit: bool(form, "cashOut") ? int(form, "goldPerUnit") : null,
        currency: str(form, "currency") as "USD",
      }),
    "Guild settings saved.",
  );
  refresh();
  return result;
}

export async function deleteGuildAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => deleteGuild(getDb(), actor, str(form, "confirm")));
  if (!result.ok) return result;
  refresh();
  redirect("/guilds?deleted=1");
}

export async function setMemberAvatarAction(id: string, avatar: string): Promise<ActionResult<unknown>> {
  const actor = await requireActor();
  const result = await attempt(() => setMemberAvatar(getDb(), actor, id, avatar));
  refresh();
  return result;
}
