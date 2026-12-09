import { resolve } from "node:path";
import { findWorkspaceRoot, migrate } from "@epicquest/db";
import { getDb } from "./db";

export async function migrateOnStart(): Promise<void> {
  const folder = process.env.MIGRATIONS_DIR ?? resolve(/*turbopackIgnore: true*/ findWorkspaceRoot(), "packages/db/migrations");
  await migrate(getDb(), folder);
}
