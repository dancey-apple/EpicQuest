import type { Metadata } from "next";
import Link from "next/link";
import { RewardForm } from "@/components/reward-form";
import { PageHeader } from "@/components/ui";
import { requireAdminActor } from "@/server/session";
import { REWARD_PRESETS } from "@/lib/presets";
import { createRewardAction } from "../../actions";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "New reward" };

export default async function NewRewardPage({ searchParams }: { searchParams: Promise<{ preset?: string }> }) {
  await requireAdminActor();
  const { preset: key } = await searchParams;
  const preset = REWARD_PRESETS.find((p) => p.key === key);
  return (
    <>
      <PageHeader title="New reward" subtitle="Pick a starter or make your own." />
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {REWARD_PRESETS.map((p) => (
          <Link
            key={p.key}
            href={`/guild/rewards/new?preset=${p.key}`}
            replace
            scroll={false}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ring-1 transition ${
              p.key === key ? "bg-arcane-500/25 ring-arcane-400" : "bg-ink-800 ring-ink-700 hover:bg-ink-700"
            }`}
          >
            <span aria-hidden><Glyph icon={p.icon} /></span>
            {p.title}
          </Link>
        ))}
      </div>
      <RewardForm key={key ?? "blank"} action={createRewardAction} preset={preset} submitLabel="Add to shop" />
    </>
  );
}
