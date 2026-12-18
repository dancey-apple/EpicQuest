# EpicQuest — Plan

EpicQuest turns chores and to-dos into quests. You earn XP to level up and gold to spend in a reward shop. It started as a web dev boot camp final project. This plan turns it into a product: a mobile app and web app for families (kids aged 4 and up), adult groups and solo users, with APIs for home dashboards such as Home Assistant and MagicMirror.

---

## 1. Review of the original prototype

Kept: the concept (quest board, XP, gold, levels), the fantasy theme, the Norse heading font and the art direction.

Problems that led to the rebuild:

- **No authentication.** Login was a stub, logout was empty, and every claim was hard-coded to user `1`.
- **The core loop was broken.** Completing a quest never awarded XP or gold. Levels were never calculated. "My Quests" showed every user's quests. "My Stats" read an array as if it were one object.
- **Inconsistent statuses** (`OPEN` / `Open` / `Active` / `Completed`), so seeded quests never appeared.
- **`summary @unique` on quests**, which ruled out repeating chores ("Take out trash" could only exist once).
- **Security:** plain-text passwords, passwords logged and echoed in API responses, a committed `dev.db` and seed file with credentials, and unauthenticated write endpoints.
- **Structure:** components lived under `pages/` (so they were routable), the Prisma/Turso setup was copied into every route with a disconnect on every request, quest card markup was duplicated, and there were unused dependencies and a 9.8 MB image on every card.
- **UI:** desktop-only layout, hover-only navigation labels, `alert()` for all feedback.

> **Action for the repo owner:** `prisma/dev.db` and `prisma/seed.js` in git history contain plain-text passwords and an email address. If the repository is public, or those passwords are used anywhere else, change them. Consider rewriting history on `main` to remove them.

---

## 2. Product direction

### Guilds
The core unit is a **Guild**. A household is one kind of guild.

| Guild type | Typical use | Defaults |
|---|---|---|
| **Family** | Parents + kids | Kids' quests need approval; parents stock the shop; kids get the simplified UI |
| **Group** | Roommates, couples, teams, clubs | Approval by a fellow member or none; rotating chores; shared shop ("skip dishes once") |
| **Solo** | A guild of one | No approval; personal rewards; habits and streaks |

Roles: **Owner**, **Admin** (co-parent or co-organizer), **Member**, and **Young Member** (a child: restricted, no email, signs in with a PIN or avatar tap). Each default is a per-guild setting, not separate code. A person can belong to several guilds.

### Rewards
- **Custom items** that guild admins create ("pick dinner", "30 min screen time").
- **Digital cosmetics catalog** for families who can't or won't stock physical rewards: avatar parts and costumes, pets, board themes, titles, victory animations.
- **Layered avatar system** (base + hair + outfit + accessory + pet) so every item works with every other item, and new content is just new art.
- **How items unlock:** bought with gold, at level milestones, through achievements, and in seasonal events.
- **Real-money exchange:** the guild sets an exchange rate (e.g. 100 gold = $1). A cash-out creates an **IOU** in the ledger, which a parent marks as paid. **The app never holds or moves money.**

### Guardrails for kids (ages 4+)
- No loot boxes or random rewards bought with currency. Kids earn gold only through quests and can never buy it.
- Real-money purchases sit behind a parent gate. No ads, no third-party tracking (Apple Kids category).
- COPPA: parents create child profiles; children have no email or personal data.

### Age bands (the parent can change them)
- **Little (4–6):** pictures, audio, very few choices, one big "Done!" button.
- **Kid (7–11):** text plus icons, browses the shop.
- **Teen (12+):** close to the adult UI, can claim quests from the board.

### Business model
| | Self-hosted (free) | Hosted (paid) |
|---|---|---|
| Core app, API, HA and MagicMirror integrations | ✅ | ✅ |
| Base cosmetics catalog | ✅ | ✅ |
| Push notifications to the mobile app | Via the hosted relay (rate-limited) or through HA | ✅ |
| Backups, accounts, no maintenance | DIY | ✅ |
| Premium cosmetic packs and pre-made "store packs" | Purchasable | Some included, or purchasable |

Licensing to decide: for example AGPL for the core plus a commercial license for the hosted service and premium art.

---

## 3. Architecture

| Layer | Choice | Why |
|---|---|---|
| Repo | pnpm workspaces monorepo: `apps/web`, `apps/mobile` (phase 2), `packages/shared`, `packages/db` | Shares types, validation and game logic |
| Language | TypeScript throughout | |
| Web + API | Next.js (App Router), server actions for the UI, versioned `/api/v1` (phase 3) | |
| Mobile | Expo (React Native) + expo-router | Reuses React skills; push notifications |
| Database | **libSQL**: a local SQLite file when self-hosted, **Turso** when hosted | Same driver and schema in both deployments |
| ORM | **Drizzle** | First-class libSQL/Turso support, including migrations |
| Auth | Server-side sessions (httpOnly cookie, hashed session tokens), scrypt password hashing; young members sign in with a PIN on a parent-authorized device | No third-party dependency; works offline and self-hosted |
| Validation | Zod schemas in `packages/shared` | One source for the UI, API and OpenAPI docs |

Hosted setup starts as a single database where every row carries a guild ID. One database per guild on Turso is an option later.

### Data model
- `users` — adult accounts (email, password hash). Young members have no user row.
- `sessions` — hashed tokens, plus the guild member currently acting on a shared device.
- `guilds` — type, settings (approval required, exchange rate, …), invite code.
- `members` — guild ↔ person, with role, display name, avatar, age band and PIN hash (young members).
- `quest_templates` — title, icon, description, XP, gold, schedule (once / daily / chosen weekdays), time of day, assignment mode (`assigned` / `rotating` / `open`), assignees, approval required.
- `quest_instances` — one occurrence on a date, with status `todo` → `submitted` → `approved` / `rejected`. Generated on demand, so self-hosting needs no cron.
- `ledger_entries` — an append-only record of XP and gold changes (quest reward, redemption, refund, adjustment). Balances and levels are calculated from it.
- `rewards` — shop items (custom or cash-out), with cost and stock.
- `redemptions` — requested → fulfilled / declined (refunded); cash-outs carry an IOU amount and a paid flag.
- Later: `cosmetics`, `member_cosmetics`, `achievements`, `api_tokens`, `webhooks`.

---

## 4. Integrations (phase 3)
1. **Kiosk display page** `/display/<token>`: today's quests per member, leaderboard and guild goal, in large type. Works on a wall tablet, MagicMirror (iframe) and HA (webpage card).
2. **REST API v1** with OpenAPI docs, server-sent events and webhooks for live updates.
3. **Home Assistant** custom integration (HACS): a sensor per member, native **To-do list** entities, and services to complete or create quests. Optional MQTT discovery.
4. **MagicMirror** module `MMM-EpicQuest`.
5. **Docker image** for self-hosting (SQLite file in a volume).

---

## 5. UI direction
- **Design system:** Norse font for headings only; a rounded readable sans-serif (Nunito) for body text. One palette: the purple "arcane" look from the cover art, with wood as an accent texture. Check contrast; support dark mode and reduced motion.
- **Mobile-first navigation:** bottom tab bar (**Today · Board · Shop · Hero**) on phones, sidebar on desktop.
- **Kid view:** big tap targets, an icon per quest, quests grouped by Morning / Afternoon / Evening, a big "Done!" with a celebration, an XP bar that fills visibly, read-aloud (later).
- **Admin view:** approval queue, quest templates and editor, schedules and rotation, member management, shop management.
- **Quest cards:** icon, title, reward chips (⭐ XP · 🪙 gold), time of day. No full-size image on each card.
- **Feedback:** toasts instead of `alert()`, friendly empty states, a kid-friendly tone (snarky copy as an optional adult setting).
- **Guild boss battle** (later): a weekly shared goal so siblings work together.

---

### Art direction

Chosen by the owner from Midjourney tests: an adventure-film fantasy world (lush, overgrown, hidden-civilisation wonder) crossed with cyberpunk tech and magic.

- **Look:** hand-inked comic linework, halftone dot texture, deep shadows lit by saturated neon magic (magenta, cyan, violet, with warm orange and acid green accents).
- **Worlds:** overgrown workshops, arcane libraries, neon streets where plants and machines grow together.
- **Magic is children's drawings come to life:** glowing neon doodles of animals and dinosaurs, as if drawn by a kid in crayon. They also become companions kids can earn.
- **Banners** (`apps/web/public/banners`, listed in `apps/web/src/lib/banners.ts`):
  - about 5:2, at least 1600×640
  - darker and calmer on the left third, where the greeting sits
  - the focal point on the right, behind the hero's avatar
  - environments only, no people
- **Prompts:** describe the style; don't name films, studios or games.
- **Avatars and icons** should follow the same look. The portrait packs found so far don't match it, so avatars likely need commissioned or AI-assisted art in this style.

### Avatars

Generated, not emoji, in two stages that share one data model.

- **Store a recipe, not a picture.** Each member's avatar is a small JSON recipe (style, plus choices like hair, skin, eyes, outfit and accessory). The app draws it as SVG wherever it's shown. Changing art styles later means new drawing code, not migrating everyone's pictures. Shop cosmetics are recipe parts a member owns.
- **Stage 1: a generator library.** [DiceBear](https://www.dicebear.com) (MIT) draws consistent cartoon characters from options, in the browser or on the server, with nothing to host. Kids build theirs on the Hero page by tapping through big option buttons, with a "surprise me" button. Each DiceBear style has its own art license (some CC0, some CC BY with credit, some with other terms), so pick one that allows commercial use and add the credit if needed.
- **Stage 2: EpicQuest's own art.** A library of layered parts (bodies, hair, outfits, hats, pets) in one consistent style. These become the earnable and buyable cosmetics.
  - **Blender as the asset factory:** model a modular character once, then render every part from the same angle and lighting into 2D layers. Blender also makes simple animations (idle bob, level-up dance) as sprite sheets. 2D layers stay light enough for old tablets. Shipping live 3D (glTF with three.js) is possible later but heavy for kids' devices.
  - **AI as an artist's assistant, offline:** use image models to explore styles and draft parts, then clean them up and lock them into the part library. Kids never type prompts and nothing about them goes to an AI service. That avoids moderation, per-image costs, inconsistent results and the privacy rules for kids' apps. Note that purely AI-generated images may not be protected by copyright in the US, so human-edited final art is safer for anything sold.

## 6. Roadmap

| Phase | Scope | Status |
|---|---|---|
| **0. Foundation** | Remove the prototype and committed DB; pnpm monorepo; TypeScript, ESLint, Vitest; Drizzle + libSQL; `.env.example`; carry the theme over | ✅ done |
| **1. Core loop (web)** | Accounts and sessions; guilds (family/group/solo), invites, young members with PINs, shared-device profile switching; quest templates with schedules and assignment modes; Today view; complete → approve → ledger; levels; reward shop with custom items and cash-out IOUs; responsive UI | ✅ first pass done (see below) |
| **2. Mobile** | Expo app, picture-first kid mode, push reminders, offline completion | |
| **3. Integrations** | API tokens, `/api/v1` + OpenAPI, kiosk page, webhooks/SSE, HA integration, MagicMirror module, Docker image | |
| **4. Polish and launch** | Layered avatars and the first cosmetics catalog, achievements, streaks, boss battles, hosted billing, push relay, privacy policy, app store submission | |

### Phase 1 follow-ups ✅ done
- Installable PWA: manifest, icons, offline page, service worker (pages always come from the network).
- Read-aloud for quest names in the Little age band (the device's built-in voice), plus a spoken cheer on completion.
- Password reset by email (any SMTP server), with `pnpm reset-link` for servers without email.
- Leaving a guild, handing it to another grown-up, deleting a guild, and deleting an account with its data.
- CI on GitHub Actions: tests, typecheck, lint and build.

### Avatar roadmap
- ✅ Little-kid frame (4–11) and the hero builder.
- **Teen frame (12+, and grown-ups for now):** in progress. See `docs/avatar/TEEN-SPEC.md`. The builder needs to know each member's frame: recipes gain a frame field, and the age band picks the frame.
- **Bodies and poses, for the banner and companions.** Full-body heroes in a few poses (standing, hero pose, waving, casting a doodle spell), with the companion beside them. Each pose needs its own body and outfit layers; the head layers can be reused by placing the bust at a fixed point on each pose. Start with one pose per frame, and only the outfits most kids pick, to keep the art count manageable. The bust stays for small icons.
- **Doodle icons:** replace the emoji around the app (nav, stats, quest and reward pictures) with kid-drawn neon line icons, drawn as sheets (prompts in `docs/avatar/CHATGPT-PROMPTS.md`). The 30 quest and 20 reward icons need a sheet each, plus one for the app's own icons.

### Open items
- Drop the unused `quest_proofs` table and `quest_templates.require_photo` column (photo proof was removed) in a later migration, once no deployed version uses them.
- License choice (open-core split).
- ✅ Hero builder for the little-kid frame (skin, eyes, brows, mouth, 14 hairstyles in 10 colours, 9 outfit styles, 11 headwear, 3 face gear). Still to do: doodle companions, the older-kid/teen/adult frame, and making new kids start with a built hero.
- Original art for the avatar layers; verify commercial rights to the Norse font and the existing images before shipping them in anything sold.
