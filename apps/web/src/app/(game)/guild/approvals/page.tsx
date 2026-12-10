import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { formatMoney, isAdmin, listRedemptions, listReviewQueue } from "@epicquest/core";
import { formatDate } from "@epicquest/shared";
import { Avatar, EmptyState, GoldChip, PageHeader, SectionTitle, XpChip } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { shortDateTime } from "@/lib/time";
import { RequestControls, ReviewControls } from "./review-controls";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const actor = await requireActor();
  const admin = isAdmin(actor);
  if (!admin && !(actor.guild.type === "group" && actor.member.role === "member")) redirect("/today");
  const db = getDb();
  const [queue, requests] = await Promise.all([
    listReviewQueue(db, actor),
    admin ? listRedemptions(db, actor, { status: "pending" }) : [],
  ]);

  return (
    <>
      <PageHeader title="Approvals" subtitle="Check finished quests and hand out rewards." />
      {queue.length === 0 && requests.length === 0 ? (
        <EmptyState icon="🎉" title="All caught up">
          Nothing is waiting for you right now.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-8">
          {queue.length > 0 && (
            <section>
              <SectionTitle>Finished quests ({queue.length})</SectionTitle>
              <ul className="flex flex-col gap-3">
                {queue.map((q) => (
                  <li key={q.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-ink-900/85 p-4 ring-1 ring-gold-400/40">
                    {q.hasProof ? (
                      <a
                        href={`/api/proofs/${q.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative block size-20 shrink-0 overflow-hidden rounded-2xl ring-1 ring-ink-600 transition hover:ring-2 hover:ring-arcane-400"
                        aria-label={`Open the photo ${q.assignee?.displayName ?? "they"} sent for ${q.title}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, per-user image */}
                        <img src={`/api/proofs/${q.id}`} alt="" className="size-full object-cover" loading="lazy" />
                        <span aria-hidden className="absolute bottom-1 right-1 rounded-md bg-ink-950/80 px-1 text-xs">📷</span>
                      </a>
                    ) : (
                      <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-ink-800 text-3xl">{q.icon}</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-extrabold">
                        {q.hasProof && <span aria-hidden>{q.icon} </span>}
                        {q.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-300">
                        {q.assignee && (
                          <span className="inline-flex items-center gap-1.5 font-bold text-ink-100">
                            <Avatar avatar={q.assignee.avatar} color={q.assignee.color} size="sm" className="size-6 text-sm" />
                            {q.assignee.displayName}
                          </span>
                        )}
                        <span>
                          {q.completedAt ? shortDateTime(q.completedAt, actor.guild.timeZone) : formatDate(q.date, { month: "short", day: "numeric" })}
                        </span>
                        <XpChip value={q.xp} />
                        <GoldChip value={q.gold} />
                      </div>
                    </div>
                    <div className="flex w-full justify-end sm:w-auto">
                      <ReviewControls id={q.id} name={q.assignee?.displayName ?? "them"} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {requests.length > 0 && (
            <section>
              <SectionTitle>Shop requests ({requests.length})</SectionTitle>
              <ul className="flex flex-col gap-3">
                {requests.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700">
                    <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-ink-800 text-3xl">{r.icon}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-extrabold">{r.title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-300">
                        <span className="inline-flex items-center gap-1.5 font-bold text-ink-100">
                          <Avatar avatar={r.member.avatar} color={r.member.color} size="sm" className="size-6 text-sm" />
                          {r.member.displayName}
                        </span>
                        <span>{shortDateTime(r.createdAt, actor.guild.timeZone)}</span>
                        <GoldChip value={r.cost} />
                        {r.cashCents !== null && r.currency && (
                          <span className="font-bold text-success-400">Owe {formatMoney(r.cashCents, r.currency)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex w-full justify-end sm:w-auto">
                      <RequestControls id={r.id} cashout={r.kind === "cashout"} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
