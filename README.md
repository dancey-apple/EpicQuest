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
| `pnpm reset-link <email>` | Make a one-hour password reset link (for servers without email) |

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

## Email and password resets

Email is optional. To send password reset links, set `SMTP_URL` (any SMTP server, e.g. `smtps://user:pass@smtp.example.com:465`), `EMAIL_FROM`, and `APP_URL` (the address people use to reach the site).

Without email, the "Forgot your password?" page tells people to ask whoever runs the server, who runs `pnpm reset-link someone@example.com` and passes on the link. Links work once, for an hour. Using one logs the account out everywhere.

## Installing on a phone

EpicQuest is an installable web app. On iPhone, open it in Safari and choose **Share → Add to Home Screen**. On Android, Chrome offers **Install app**. It then opens full screen like a native app. Installing needs HTTPS, except on `localhost`.

## Photo proof

A quest can ask for a photo when it's turned in for approval. Photos are shrunk to a small JPEG on the phone before upload, which also strips location data. They're stored in the database, so there's no file storage to set up, are visible only to the kid and the guild's grown-ups, and are deleted after 30 days.
