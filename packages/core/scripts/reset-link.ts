/**
 * Makes a one-hour password reset link, for servers without email:
 *   pnpm reset-link someone@example.com
 * Set APP_URL (e.g. http://192.168.1.20:3000) to print a full link.
 */
import { resolve } from "node:path";
import { createDb, dbConfigFromEnv, findWorkspaceRoot, migrate } from "@epicquest/db";
import { requestPasswordReset } from "../src";

const root = findWorkspaceRoot();
try {
  process.loadEnvFile(resolve(root, ".env"));
} catch {
  // No .env file.
}

const email = process.argv[2];
if (!email) {
  console.error("Usage: pnpm reset-link <email>");
  process.exit(1);
}

const db = createDb(dbConfigFromEnv(), root);
await migrate(db);
const request = await requestPasswordReset(db, email);
if (!request) {
  console.error(`No reset link made: there's no account for ${email}, or it asked for 3 links in the last hour.`);
  process.exit(1);
}
const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
console.log(`Reset link for ${request.user.email} (works once, until ${request.expiresAt.toLocaleTimeString()}):`);
console.log(`${base}/reset-password/${request.token}`);
db.$client.close();
