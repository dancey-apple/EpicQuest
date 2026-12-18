import type { Metadata } from "next";
import Link from "next/link";
import { listRewards } from "@epicquest/core";
import { Flash } from "@/components/flash";
import { Badge, ButtonLink, EmptyState, GoldChip, PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Reward shop" };

export default async function RewardsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const actor = await requireAdminActor();
  const rewards = await listRewards(getDb(), actor);
  const params = await searchParams;
  return (
    <>
      <Flash params={params} messages={{ created: "Reward added to the shop.", saved: "Reward saved.", removed: "Reward removed." }} />
      <PageHeader title="Reward shop" subtitle="What your guild can spend its gold on." action={<ButtonLink href="/guild/rewards/new">+ New reward</ButtonLink>} />
      {rewards.length === 0 ? (
        <EmptyState icon="🎁" title="The shop is empty">
          <p>Treats, privileges and screen time all work well. Nothing to buy? Rewards can be free things like &ldquo;pick the movie&rdquo;.</p>
          <ButtonLink href="/guild/rewards/new" className="mt-4">
            Add a reward
          </ButtonLink>
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rewards.map((r) => (
            <li key={r.id}>
              <Link href={`/guild/rewards/${r.id}`} className="flex items-center gap-4 rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700 transition hover:ring-2 hover:ring-arcane-400">
                <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink-800 text-3xl"><Glyph icon={r.icon} className="size-[88%]! align-middle" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-extrabold">{r.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <GoldChip value={r.cost} />
                    {r.stock !== null && <Badge tone={r.stock === 0 ? "danger" : "default"}>{r.stock} left</Badge>}
                    {!r.requiresApproval && <Badge tone="arcane">Instant</Badge>}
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
