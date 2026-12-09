/**
 * Brings the database schema up to date when the server starts, so a fresh
 * install or an upgrade works without a separate step. Set AUTO_MIGRATE=false
 * to manage migrations yourself.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.AUTO_MIGRATE !== "false") {
    const { migrateOnStart } = await import("./server/migrate-on-start");
    await migrateOnStart();
  }
}
