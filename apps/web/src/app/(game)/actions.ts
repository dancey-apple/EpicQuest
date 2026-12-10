"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  cashOut,
  changePassword,
  claimQuest,
  completeQuest,
  deleteOtherSessions,
  DomainError,
  leaveGuild,
  purchaseReward,
  resolveRedemption,
  setMemberPin,
  unclaimQuest,
  updateMemberProfile,
  withdrawQuest,
  type CompletionResult,
} from "@epicquest/core";
import type { AgeBand } from "@epicquest/shared";
import { attempt, attemptForm, type ActionResult, type FormState } from "@/server/actions";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { int, str } from "@/lib/form";

function refresh() {
  revalidatePath("/", "layout");
}

/** Marks a quest done. `form` carries the proof photo, when the quest asks for one. */
export async function completeQuestAction(id: string, form?: FormData): Promise<ActionResult<CompletionResult>> {
  const actor = await requireActor();
  const result = await attempt(async () => {
    const file = form?.get("photo");
    const photo =
      file instanceof File && file.size > 0
        ? { mimeType: file.type, data: Buffer.from(await file.arrayBuffer()) }
        : undefined;
    return completeQuest(getDb(), actor, id, new Date(), photo);
  });
  refresh();
  return result;
}

export async function claimQuestAction(id: string): Promise<ActionResult<void>> {
  const actor = await requireActor();
  const result = await attempt(() => claimQuest(getDb(), actor, id), "It's yours! Go get it.");
  refresh();
  return result;
}

export async function unclaimQuestAction(id: string): Promise<ActionResult<void>> {
  const actor = await requireActor();
  const result = await attempt(() => unclaimQuest(getDb(), actor, id), "Quest is back up for grabs.");
  refresh();
  return result;
}

export async function withdrawQuestAction(id: string): Promise<ActionResult<void>> {
  const actor = await requireActor();
  const result = await attempt(() => withdrawQuest(getDb(), actor, id), "Taken back. Finish it up and try again.");
  refresh();
  return result;
}

export async function purchaseAction(rewardId: string): Promise<ActionResult<{ status: string; title: string }>> {
  const actor = await requireActor();
  const result = await attempt(async () => {
    const r = await purchaseReward(getDb(), actor, rewardId);
    return { status: r.status, title: r.title };
  });
  refresh();
  return result;
}

export async function cancelRequestAction(id: string): Promise<ActionResult<void>> {
  const actor = await requireActor();
  const result = await attempt(() => resolveRedemption(getDb(), actor, id, "cancel"), "Cancelled, and your gold is back.");
  refresh();
  return result;
}

export async function cashOutAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(() => cashOut(getDb(), actor, int(form, "units")), "Cash-out requested! A grown-up will pay you.");
  refresh();
  return result;
}

export async function updateMyProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const result = await attemptForm(
    () =>
      updateMemberProfile(getDb(), actor, actor.member.id, {
        displayName: str(form, "displayName"),
        avatar: str(form, "avatar"),
        color: str(form, "color"),
        ageBand: (actor.member.ageBand as AgeBand | null) ?? null,
      }),
    "Looking good, hero!",
  );
  refresh();
  return result;
}

export async function setMyPinAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  const clear = str(form, "intent") === "clear";
  const result = await attemptForm(
    () => setMemberPin(getDb(), actor, actor.member.id, clear ? null : str(form, "pin")),
    clear ? "PIN removed." : "PIN saved.",
  );
  refresh();
  return result;
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const actor = await requireActor();
  return attemptForm(async () => {
    if (actor.member.userId !== actor.session.user.id) {
      throw new DomainError("forbidden", "Switch to your own profile to change your password.");
    }
    if (str(form, "password") !== str(form, "confirm")) {
      throw new DomainError("invalid", "The new passwords don't match.", "confirm");
    }
    await changePassword(getDb(), actor.session.user, str(form, "current"), str(form, "password"));
    await deleteOtherSessions(getDb(), actor.session.user.id, actor.session.session.id);
  }, "Password changed. Other devices have been logged out.");
}

export async function leaveGuildAction(): Promise<void> {
  const actor = await requireActor();
  if (actor.member.userId !== actor.session.user.id) {
    throw new DomainError("forbidden", "Switch to your own profile to leave the guild.");
  }
  await leaveGuild(getDb(), actor);
  refresh();
  redirect("/guilds?left=1");
}
