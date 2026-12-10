import { resolve } from "node:path";
import { createDb, dbConfigFromEnv, findWorkspaceRoot, type Db } from "@epicquest/db";

const globalForDb = globalThis as { __epicquestDb?: Db };

/** One client per server process, shared across hot reloads in development. */
export function getDb(): Db {
  if (!globalForDb.__epicquestDb) {
    const root = findWorkspaceRoot();
    if (!process.env.DATABASE_URL && !process.env.TURSO_DATABASE_URL) {
      try {
        // The repository-root .env is shared by the web app and the scripts.
        process.loadEnvFile(resolve(/*turbopackIgnore: true*/ root, ".env"));
      } catch {
        // No .env: fall back to the default local database file.
      }
    }
    globalForDb.__epicquestDb = createDb(dbConfigFromEnv(), root);
  }
  return globalForDb.__epicquestDb;
}
