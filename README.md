# EpicQuest

Chores and to-dos become quests. Finish them to earn **XP** (level up your hero) and **gold** (spend it in your guild's reward shop).

- **Families:** parents create quests and stock the shop; kids get their own profiles (no email needed), tap **Done!** and a grown-up approves.
- **Groups:** roommates, couples and teams take turns and check each other's work.
- **Solo:** your own to-dos and habits, with streaks and rewards.

See [PLAN.md](PLAN.md) for the product direction and roadmap.

## Getting started

Requires Node.js 22+ and pnpm 10 (`corepack enable` gives you pnpm).

```bash
pnpm install
cp .env.example .env       # optional: the defaults use ./data/epicquest.db
pnpm db:seed               # optional: a demo family to explore
pnpm dev                   # http://localhost:3000
```

The database schema is applied automatically when the server starts. To run migrations yourself, use `pnpm db:migrate` and set `AUTO_MIGRATE=false`.

**Demo login** (after `pnpm db:seed`): `demo@epicquest.local` / `adventure123`. Ada's PIN is `1234`; Bo has no PIN.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the web app in development mode |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm test` | Unit and integration tests (Vitest, real SQLite files) |
| `pnpm typecheck` | Type-check every package |
| `pnpm lint` | ESLint |
| `pnpm db:generate` | Create a migration after changing `packages/db/src/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Add the demo family |

## Project layout

```
apps/web          Next.js app (App Router, server actions, Tailwind)
packages/core     Game rules: accounts, guilds, quests, approvals, ledger, shop
packages/db       Drizzle schema, migrations and the libSQL client
packages/shared   Constants, level curve, schedules and Zod validation
```

Every rule (who can approve, what a quest pays, whether you can afford a reward) lives in `packages/core` and is enforced on the server, so the upcoming mobile app and public API reuse it as-is.

## Database: self-hosted or Turso

EpicQuest uses [libSQL](https://github.com/tursodatabase/libsql), so the same code runs on:

- **a local SQLite file** (the default, ideal for self-hosting): `DATABASE_URL=file:./data/epicquest.db`
- **[Turso](https://turso.tech)** (hosted): `DATABASE_URL=libsql://…` plus `DATABASE_AUTH_TOKEN=…`

Relative `file:` paths resolve from the repository root.

## Self-hosting on your network

Session cookies are marked `Secure` in production. If you serve EpicQuest over plain HTTP on your LAN (e.g. `http://192.168.1.20:3000`), set `SECURE_COOKIES=false`, or put it behind HTTPS.
