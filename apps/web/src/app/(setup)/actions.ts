"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createGuild, deleteAccount, findOwnMembership, joinGuild, listProfiles, setActiveMember, switchProfile } from "@epicquest/core";
import type { GuildType } from "@epicquest/shared";
import { attempt, attemptForm, type FormState } from "@/server/actions";
import { getDb } from "@/server/db";
import { clearSessionCookie, requireSession } from "@/server/session";
import { str } from "@/lib/form";

export async function createGuildAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requireSession();
  const db = getDb();
  const result = await attempt(async () => {
    const { guild, member } = await createGuild(db, session.user, {
      name: str(form, "name"),
      type: str(form, "type") as GuildType,
      timeZone: str(form, "timeZone") || "UTC",
    });
    await setActiveMember(db, session.session.id, member.id);
    return guild.type;
  });
  if (!result.ok) return { ok: false, error: result.error, fieldErrors: result.fieldErrors, at: Date.now() };
  revalidatePath("/", "layout");
  redirect(result.data === "solo" ? "/guild/quests/new?welcome=1" : "/guild/members?welcome=1");
}

export async function joinGuildAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requireSession();
  const db = getDb();
  const result = await attemptForm(async () => {
    const { member } = await joinGuild(db, session.user, str(form, "code"));
    await setActiveMember(db, session.session.id, member.id);
  });
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  redirect("/today");
}

/** Enters a guild as yourself. Families with kids go to the profile picker first. */
export async function enterGuildAction(form: FormData): Promise<void> {
  const session = await requireSession();
  const db = getDb();
  const own = await findOwnMembership(db, session.user.id, str(form, "guildId"));
  if (!own) redirect("/guilds");
  await setActiveMember(db, session.session.id, own.id);
  const profiles = await listProfiles(db, session.user.id, own.guildId);
  revalidatePath("/", "layout");
  redirect(profiles.length > 1 ? "/who" : "/today");
}

export async function switchProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requireSession();
  const result = await attemptForm(() =>
    switchProfile(getDb(), session, str(form, "memberId"), {
      pin: str(form, "pin") || undefined,
      password: str(form, "password") || undefined,
    }),
  );
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  redirect("/today");
}

export async function deleteAccountAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requireSession();
  const result = await attemptForm(() => deleteAccount(getDb(), session.user, str(form, "password")));
  if (!result.ok) return result;
  await clearSessionCookie();
  redirect("/?goodbye=1");
}
