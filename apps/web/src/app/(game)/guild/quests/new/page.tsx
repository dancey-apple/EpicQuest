import type { Metadata } from "next";
import Link from "next/link";
import { guildToday, listMembers } from "@epicquest/core";
import { QuestForm } from "@/components/quest-form";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { QUEST_PRESETS } from "@/lib/presets";
import { createQuestAction } from "../../actions";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "New quest" };

export default async function NewQuestPage({ searchParams }: { searchParams: Promise<{ preset?: string; welcome?: string }> }) {
  const actor = await requireAdminActor();
  const { preset: presetKey, welcome } = await searchParams;
  const members = await listMembers(getDb(), actor.guild.id);
  const preset = QUEST_PRESETS.find((p) => p.key === presetKey);

  return (
    <>
      <PageHeader
        title="New quest"
        subtitle={welcome ? "Your guild is ready! Add your first quest to get started." : "Pick a starter or make your own."}
      />
      <section className="mb-6">
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-ink-400">Quick start</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {QUEST_PRESETS.map((p) => (
            <Link
              key={p.key}
              href={`/guild/quests/new?preset=${p.key}`}
              replace
              scroll={false}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ring-1 transition ${
                p.key === presetKey ? "bg-arcane-500/25 ring-arcane-400" : "bg-ink-800 ring-ink-700 hover:bg-ink-700"
              }`}
            >
              <span aria-hidden><Glyph icon={p.icon} /></span>
              {p.title}
            </Link>
          ))}
        </div>
      </section>
      <QuestForm
        key={presetKey ?? "blank"}
        action={createQuestAction}
        members={members}
        today={guildToday(actor.guild)}
        preset={preset}
        guildRequiresApproval={actor.guild.requireApproval}
        submitLabel="Create quest"
      />
    </>
  );
}
