import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDb, migrate, type Db, type Guild, type Member, type User } from "@epicquest/db";
import type { GuildType } from "@epicquest/shared";
import { addYoungMember, createGuild, signUp, type Actor } from "../src";

/** A fresh, migrated SQLite file per test. */
export async function setupDb(): Promise<{ db: Db; cleanup: () => void }> {
  const dir = mkdtempSync(join(tmpdir(), "epicquest-test-"));
  const db = createDb({ url: `file:${join(dir, "test.db")}` });
  await migrate(db);
  return {
    db,
    cleanup: () => {
      db.$client.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

let counter = 0;
export async function makeUser(db: Db, name = "Parent"): Promise<User> {
  counter++;
  return signUp(db, { name, email: `user${counter}@example.com`, password: "correct horse" });
}

export interface Family {
  owner: User;
  guild: Guild;
  parent: Actor;
  kidA: Member;
  kidB: Member;
  actorFor: (member: Member) => Actor;
}

export async function makeGuild(db: Db, type: GuildType = "family", timeZone = "UTC"): Promise<Family> {
  const owner = await makeUser(db);
  const { guild, member } = await createGuild(db, owner, { name: "The Apples", type, timeZone });
  const parent: Actor = { guild, member };
  const kidA = await addYoungMember(db, parent, {
    displayName: "Ada",
    avatar: "🧚",
    color: "#ec4899",
    ageBand: "kid",
    pin: "1234",
  });
  const kidB = await addYoungMember(db, parent, {
    displayName: "Bo",
    avatar: "🦖",
    color: "#22c55e",
    ageBand: "little",
  });
  return { owner, guild, parent, kidA, kidB, actorFor: (m) => ({ guild, member: m }) };
}

export const daily = (overrides: Record<string, unknown> = {}) => ({
  title: "Make bed",
  description: "",
  icon: "🛏️",
  xp: 10,
  gold: 5,
  scheduleType: "daily" as const,
  weekdays: [],
  startDate: "2026-12-01",
  endDate: null,
  timeOfDay: "morning" as const,
  assignmentMode: "assigned" as const,
  assigneeIds: [] as string[],
  requireApproval: null,
  requirePhoto: false,
  ...overrides,
});

/** Noon UTC on a date, so "today" is that date in UTC guilds. */
export const at = (date: string) => new Date(`${date}T12:00:00Z`);
