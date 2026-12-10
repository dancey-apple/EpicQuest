import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSessionContext, isAdmin, type Actor, type SessionContext } from "@epicquest/core";
import { getDb } from "./db";

export const SESSION_COOKIE = "eq_session";

/**
 * The cookie outlives the session on purpose (400 days is the browser
 * maximum); the server-side session decides when you're actually logged out.
 */
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

function secureCookies(): boolean {
  const setting = process.env.SECURE_COOKIES;
  if (setting === "true") return true;
  if (setting === "false") return false;
  return process.env.NODE_ENV === "production";
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(),
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** The current session, looked up once per request. */
export const getSession = cache(async (): Promise<SessionContext | null> => {
  const token = await getSessionToken();
  if (!token) return null;
  return getSessionContext(getDb(), token);
});

export async function requireSession(): Promise<SessionContext> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export interface ActorContext extends Actor {
  session: SessionContext;
}

/** The member this device is playing as. Sends you to pick one if there isn't one. */
export async function requireActor(): Promise<ActorContext> {
  const session = await requireSession();
  if (!session.member || !session.guild) redirect("/guilds");
  return { member: session.member, guild: session.guild, session };
}

export async function requireAdminActor(): Promise<ActorContext> {
  const actor = await requireActor();
  if (!isAdmin(actor)) redirect("/today");
  return actor;
}
