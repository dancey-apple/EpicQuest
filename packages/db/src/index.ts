import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate as runMigrations } from "drizzle-orm/libsql/migrator";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as schema from "./schema";

export * from "./schema";
export { schema };

export type Db = LibSQLDatabase<typeof schema> & { $client: Client };

export interface DbConfig {
  /** `file:./data/epicquest.db` locally, `libsql://…` for Turso. */
  url: string;
  authToken?: string;
}

/**
 * The monorepo root (the folder with pnpm-workspace.yaml), searching up from
 * `start`. Falls back to `start`, e.g. in a standalone deployment.
 */
export function findWorkspaceRoot(start: string = process.cwd()): string {
  let dir = resolve(/*turbopackIgnore: true*/ start);
  for (;;) {
    if (existsSync(resolve(/*turbopackIgnore: true*/ dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(/*turbopackIgnore: true*/ start);
    dir = parent;
  }
}

/**
 * Opens the database. Relative `file:` paths resolve against `baseDir`
 * (default: the workspace root), so every app and script finds the same file.
 */
export function createDb({ url, authToken }: DbConfig, baseDir: string = findWorkspaceRoot()): Db {
  if (url.startsWith("file:")) {
    const path = url.slice("file:".length);
    if (path && path !== ":memory:") {
      const absolute = isAbsolute(path) ? path : resolve(/*turbopackIgnore: true*/ baseDir, path);
      mkdirSync(dirname(absolute), { recursive: true });
      url = `file:${absolute}`;
    }
  }
  const isLocal = url.startsWith("file:");
  // `timeout` is SQLite's busy timeout for local files: wait for a lock
  // instead of failing when two requests write at once.
  const client = createClient({ url, authToken, ...(isLocal ? { timeout: 5000 } : {}) });
  if (isLocal && !url.endsWith(":memory:")) {
    // WAL lets readers run alongside a writer. The setting is stored in the
    // database file, so setting it once is enough.
    void client.execute("PRAGMA journal_mode = WAL").catch(() => {});
  }
  return drizzle(client, { schema }) as Db;
}

export function dbConfigFromEnv(env: NodeJS.ProcessEnv = process.env): DbConfig {
  // TURSO_* are the names the original prototype (and its Vercel project) used.
  return {
    url: env.DATABASE_URL || env.TURSO_DATABASE_URL || "file:./data/epicquest.db",
    authToken: env.DATABASE_AUTH_TOKEN || env.TURSO_AUTH_TOKEN || undefined,
  };
}

/** Where the SQL migrations live, next to this package's source. */
export function migrationsFolder(): string {
  return resolve(/*turbopackIgnore: true*/ dirname(fileURLToPath(import.meta.url)), "../migrations");
}

export async function migrate(db: Db, folder: string = migrationsFolder()): Promise<void> {
  await runMigrations(db, { migrationsFolder: folder });
}
