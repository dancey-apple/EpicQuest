"use server";

import { redirect } from "next/navigation";
import {
  authenticate,
  DomainError,
  createSession,
  deleteSession,
  listMemberships,
  requestPasswordReset,
  resetPassword,
  signUp,
} from "@epicquest/core";
import { attemptForm, type FormState } from "@/server/actions";
import { appUrl, emailEnabled, passwordResetEmail, sendEmail } from "@/server/email";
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

export async function forgotPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  return attemptForm(async () => {
    if (!emailEnabled()) throw new Error("Email isn't set up on this server");
    const request = await requestPasswordReset(db, str(form, "email"));
    if (!request) return; // Same answer whether or not the account exists.
    const link = `${await appUrl()}/reset-password/${request.token}`;
    try {
      await sendEmail(passwordResetEmail(request.user.email, request.user.name, link));
    } catch (error) {
      // Logged for the operator; the person sees the same answer as always.
      console.error("Couldn't send a password reset email", error);
    }
  }, "If that email has an account, a reset link is on its way. Check your inbox (and spam).");
}

export async function resetPasswordAction(token: string, _: FormState, form: FormData): Promise<FormState> {
  const db = getDb();
  const result = await attemptForm(async () => {
    if (str(form, "password") !== str(form, "confirm")) {
      throw new DomainError("invalid", "The passwords don't match.", "confirm");
    }
    const user = await resetPassword(db, token, str(form, "password"));
    const memberships = await listMemberships(db, user.id);
    const only = memberships.length === 1 ? memberships[0]!.member.id : null;
    const session = await createSession(db, user.id, only);
    await setSessionCookie(session.token);
  });
  if (result.ok) redirect("/guilds?reset=1");
  return result;
}
