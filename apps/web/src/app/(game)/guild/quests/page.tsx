import type { Metadata } from "next";
import Link from "next/link";
import { listMembers, listTemplates, templateSchedule } from "@epicquest/core";
import { ASSIGNMENT_MODE_LABELS, describeSchedule, TIME_OF_DAY_ICONS } from "@epicquest/shared";
import { Avatar, ButtonLink, EmptyState, GoldChip, PageHeader, XpChip } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { Flash } from "@/components/flash";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Quests" };

export default async function QuestsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const actor = await requireAdminActor();
  const db = getDb();
  const [templates, members] = await Promise.all([listTemplates(db, actor), listMembers(db, actor.guild.id)]);
  const byId = new Map(members.map((m) => [m.id, m]));
  const params = await searchParams;

  return (
    <>
      <Flash params={params} messages={{ created: "Quest created! It's on the board.", saved: "Quest saved.", removed: "Quest removed." }} />
      <PageHeader title="Quests" subtitle="Everything your guild does, and how often." action={<ButtonLink href="/guild/quests/new">+ New quest</ButtonLink>} />
      {templates.length === 0 ? (
        <EmptyState icon="📜" title="No quests yet">
          <p>Create the first one: making beds, feeding the dog, homework…</p>
          <ButtonLink href="/guild/quests/new" className="mt-4">
            Create a quest
          </ButtonLink>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {templates.map((t) => (
            <li key={t.id}>
              <Link href={`/guild/quests/${t.id}`} className="flex items-center gap-4 rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700 transition hover:ring-2 hover:ring-arcane-400">
                <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink-800 text-3xl"><Glyph icon={t.icon} className="size-[88%]! align-middle" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-extrabold">{t.title}</h3>
                  <p className="text-sm text-ink-300">
                    <Glyph icon={TIME_OF_DAY_ICONS[t.timeOfDay]} /> {describeSchedule(templateSchedule(t))} · {ASSIGNMENT_MODE_LABELS[t.assignmentMode]}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <XpChip value={t.xp} />
                    <GoldChip value={t.gold} />
                    {t.assigneeIds.map((id) => {
                      const m = byId.get(id);
                      return m ? <Avatar key={id} avatar={m.avatar} color={m.color} size="sm" className="size-6 text-sm" /> : null;
                    })}
                  </div>
                </div>
                <span aria-hidden className="text-ink-500">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
