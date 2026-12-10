"use server";

import { redirect } from "next/navigation";
import { authenticate, createSession, deleteSession, listMemberships, signUp } from "@epicquest/core";
import { attemptForm, type FormState } from "@/server/actions";
import { getDb } from "@/server/db";
import { clearSessionCookie, getSessionToken, setSessionCookie } from "@/server/session";
import { str } from "@/lib/form";

export async function signupAction(_: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  const result = await attemptForm(async () => {
    const user = await signUp(db, { name: str(form, "name"), email: str(form, "email"), password: str(form, "password") });
    const { token } = await createSession(db, user.id);
    await setSessionCookie(token);
  });
  if (result.ok) redirect("/onboarding");
  return result;
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  const result = await attemptForm(async () => {
    const user = await authenticate(db, { email: str(form, "email"), password: str(form, "password") });
    // With a single guild, go straight in as yourself.
    const memberships = await listMemberships(db, user.id);
    const only = memberships.length === 1 ? memberships[0]!.member.id : null;
    const { token } = await createSession(db, user.id, only);
    await setSessionCookie(token);
  });
  if (result.ok) redirect("/guilds");
  return result;
}

export async function logoutAction(): Promise<void> {
  const token = await getSessionToken();
  if (token) await deleteSession(getDb(), token);
  await clearSessionCookie();
  redirect("/");
}
