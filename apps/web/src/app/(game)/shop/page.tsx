import type { Metadata } from "next";
import { formatMoney, getBalance, isAdmin, listRedemptions, listRewards } from "@epicquest/core";
import { CancelRequestButton } from "@/components/cancel-request-button";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { RewardCard } from "@/components/reward-card";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { shortDateTime } from "@/lib/time";
import { cashOutAction } from "../actions";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Shop" };

const STATUS = {
  pending: { label: "Waiting", tone: "warning" },
  fulfilled: { label: "Done", tone: "success" },
  declined: { label: "Refunded", tone: "default" },
} as const;

export default async function ShopPage() {
  const actor = await requireActor();
  const db = getDb();
  const [balance, rewards, requests] = await Promise.all([
    getBalance(db, actor.member.id),
    listRewards(db, actor),
    listRedemptions(db, actor, { mineOnly: true, limit: 15 }),
  ]);
  const rate = actor.guild.goldPerUnit;
  const admin = isAdmin(actor);

  return (
    <>
      <PageHeader
        title="Reward Shop"
        subtitle="Spend the gold you've earned."
        action={
          <div className="rounded-2xl bg-gold-400/10 px-4 py-2 text-right ring-1 ring-gold-400/40">
            <div className="text-xs font-bold uppercase tracking-wider text-gold-300/80">Your gold</div>
            <div className="text-3xl font-extrabold text-gold-300">🪙 {balance.gold}</div>
          </div>
        }
      />

      {rewards.length === 0 ? (
        <EmptyState icon="🎁" title="The shop is empty">
          {admin ? (
            <>
              <p>Stock it with treats, privileges or screen time.</p>
              <ButtonLink href="/guild/rewards/new" className="mt-4">
                Add a reward
              </ButtonLink>
            </>
          ) : (
            "Ask a guild officer to stock it with rewards."
          )}
        </EmptyState>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2">
          {rewards.map((r) => (
            <RewardCard key={r.id} reward={r} gold={balance.gold} />
          ))}
        </section>
      )}

      {rate && (
        <Card className="mt-8">
          <SectionTitle>💵 Cash out</SectionTitle>
          <p className="-mt-2 mb-4 text-sm text-ink-300">
            {rate} gold = {formatMoney(100, actor.guild.currency)}. A grown-up pays you, then marks it as paid.
          </p>
          <ActionForm action={cashOutAction} className="flex flex-wrap items-end gap-3" resetOnSuccess>
            <Field name="units" label={`How many ${actor.guild.currency === "USD" ? "dollars" : actor.guild.currency}?`} className="w-40">
              <Input name="units" type="number" inputMode="numeric" min={1} defaultValue={1} required />
            </Field>
            <SubmitButton variant="gold" pendingText="Requesting…">
              Cash out
            </SubmitButton>
            <div className="w-full">
              <FormError />
            </div>
          </ActionForm>
        </Card>
      )}

      {requests.length > 0 && (
        <section className="mt-8">
          <SectionTitle>Your purchases</SectionTitle>
          <ul className="flex flex-col divide-y divide-ink-800 rounded-2xl bg-ink-900/70 ring-1 ring-ink-700">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <span aria-hidden className="text-2xl"><Glyph icon={r.icon} /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{r.title}</div>
                  <div className="text-xs text-ink-400">
                    {shortDateTime(r.createdAt, actor.guild.timeZone)} · 🪙 {r.cost}
                  </div>
                </div>
                <Badge tone={STATUS[r.status].tone}>{r.kind === "cashout" && r.status === "fulfilled" ? "Paid" : STATUS[r.status].label}</Badge>
                {r.status === "pending" && <CancelRequestButton id={r.id} />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
