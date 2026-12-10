import { resolve } from "node:path";
import { createDb, dbConfigFromEnv, findWorkspaceRoot, migrate } from "../src/index";

const root = findWorkspaceRoot();
try {
  process.loadEnvFile(resolve(root, ".env"));
} catch {
  // No .env file; use the environment as-is.
}

const config = dbConfigFromEnv();
const db = createDb(config, root);
await migrate(db);
console.log(`Migrated ${config.url}`);
db.$client.close();
