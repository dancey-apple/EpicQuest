import type { Db, Guild, Member } from "@epicquest/db";
import { isAdminRole } from "@epicquest/shared";
import { forbidden } from "./errors";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Either the database or an open transaction. */
export type Executor = Db | Tx;

/** Who is acting: a guild member, possibly on someone else's device. */
export interface Actor {
  member: Member;
  guild: Guild;
}

export function isAdmin(actor: Actor): boolean {
  return isAdminRole(actor.member.role);
}

export function requireAdmin(actor: Actor): void {
  if (!isAdmin(actor)) throw forbidden("Only the guild master or an officer can do that.");
}
