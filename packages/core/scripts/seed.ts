/**
 * Creates a demo family guild to explore:
 *   pnpm db:seed
 * Log in as demo@epicquest.local / adventure123. Ada's PIN is 1234.
 */
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { createDb, dbConfigFromEnv, findWorkspaceRoot, migrate, users } from "@epicquest/db";
import { addDays } from "@epicquest/shared";
import {
  addYoungMember,
  adjustBalance,
  completeQuest,
  createGuild,
  createReward,
  createTemplate,
  getDayBoard,
  guildToday,
  reviewQuest,
  signUp,
  updateGuildSettings,
  type Actor,
} from "../src";

const root = findWorkspaceRoot();
try {
  process.loadEnvFile(resolve(root, ".env"));
} catch {
  // No .env file.
}
const db = createDb(dbConfigFromEnv(), root);
await migrate(db);

const EMAIL = "demo@epicquest.local";
if (await db.query.users.findFirst({ where: eq(users.email, EMAIL) })) {
  console.log(`The demo account already exists. Log in as ${EMAIL} / adventure123`);
  process.exit(0);
}

const timeZone = process.env.SEED_TZ ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
const user = await signUp(db, { name: "Dana", email: EMAIL, password: "adventure123" });
const { guild, member } = await createGuild(db, user, { name: "House Apple", type: "family", timeZone });
const settled = await updateGuildSettings(db, { guild, member }, {
  name: guild.name,
  timeZone,
  requireApproval: true,
  goldPerUnit: 100,
  currency: "USD",
});
const parent: Actor = { guild: settled, member };

const ada = await addYoungMember(db, parent, { displayName: "Ada", avatar: "🧚", color: "#ec4899", ageBand: "kid", pin: "1234" });
const bo = await addYoungMember(db, parent, { displayName: "Bo", avatar: "🦖", color: "#22c55e", ageBand: "little" });

const today = guildToday(settled);
const start = addDays(today, -6);
const base = { description: "", endDate: null, requireApproval: null, requirePhoto: false, weekdays: [] as number[] };

await createTemplate(db, parent, { ...base, title: "Make your bed", icon: "🛏️", xp: 10, gold: 2, scheduleType: "daily", startDate: start, timeOfDay: "morning", assignmentMode: "assigned", assigneeIds: [ada.id, bo.id] });
await createTemplate(db, parent, { ...base, title: "Brush your teeth", icon: "🪥", xp: 5, gold: 1, scheduleType: "daily", startDate: start, timeOfDay: "evening", assignmentMode: "assigned", assigneeIds: [ada.id, bo.id], requireApproval: false });
await createTemplate(db, parent, { ...base, title: "Feed Biscuit", description: "One scoop of food and fresh water.", icon: "🐶", xp: 10, gold: 3, scheduleType: "daily", startDate: start, timeOfDay: "morning", assignmentMode: "rotating", assigneeIds: [ada.id, bo.id] });
await createTemplate(db, parent, { ...base, title: "Homework", icon: "✏️", xp: 20, gold: 5, scheduleType: "weekly", weekdays: [1, 2, 3, 4, 5], startDate: start, timeOfDay: "afternoon", assignmentMode: "assigned", assigneeIds: [ada.id] });
await createTemplate(db, parent, { ...base, title: "Take out the trash", icon: "🗑️", xp: 15, gold: 4, scheduleType: "daily", startDate: start, timeOfDay: "evening", assignmentMode: "open", assigneeIds: [] });
await createTemplate(db, parent, { ...base, title: "Tidy your toys", icon: "🧸", xp: 10, gold: 2, scheduleType: "daily", startDate: start, timeOfDay: "evening", assignmentMode: "assigned", assigneeIds: [bo.id] });
await createTemplate(db, parent, { ...base, title: "Mow the lawn", icon: "🌱", xp: 30, gold: 0, scheduleType: "weekly", weekdays: [6], startDate: start, timeOfDay: "anytime", assignmentMode: "assigned", assigneeIds: [member.id] });

for (const r of [
  { title: "30 minutes of screen time", icon: "🎮", cost: 30, stock: null, requiresApproval: true },
  { title: "Pick dessert", icon: "🍦", cost: 25, stock: null, requiresApproval: true },
  { title: "Family movie night pick", icon: "🎬", cost: 50, stock: null, requiresApproval: true },
  { title: "Golden dragon sticker", icon: "🐉", cost: 15, stock: 3, requiresApproval: false },
]) {
  await createReward(db, parent, { ...r, description: null });
}

// A few days of history so streaks, levels and the ledger have something to show.
for (let d = 6; d >= 1; d--) {
  const date = addDays(today, -d);
  const now = new Date();
  const board = await getDayBoard(db, parent, date, now);
  for (const q of board) {
    if (q.date !== date || !q.assignee || q.assignee.role !== "young") continue;
    if (q.assignee.id === bo.id && d % 3 === 0) continue; // Bo misses a few
    const kid = { guild: settled, member: q.assignee.id === ada.id ? ada : bo };
    const result = await completeQuest(db, kid, q.id, now);
    if (result.status === "submitted") await reviewQuest(db, parent, q.id, "approve", undefined, now);
  }
}
await adjustBalance(db, parent, { memberId: ada.id, xp: 0, gold: 40, note: "Birthday bonus 🎂" });

// Added after the history so the past days don't need photos.
await createTemplate(db, parent, { ...base, title: "Tidy your room", description: "Snap a photo when it's done!", icon: "🧹", xp: 15, gold: 4, scheduleType: "daily", startDate: today, timeOfDay: "afternoon", assignmentMode: "assigned", assigneeIds: [ada.id], requireApproval: true, requirePhoto: true });

console.log(`Seeded "${settled.name}" (${timeZone}).`);
console.log(`Log in as ${EMAIL} / adventure123. Ada's PIN is 1234; Bo has no PIN.`);
db.$client.close();
