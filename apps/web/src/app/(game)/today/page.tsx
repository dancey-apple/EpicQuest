import type { Metadata } from "next";
import Link from "next/link";
import { countReviewQueue, getDayBoard, guildToday, isAdmin, questsFor, type QuestView } from "@epicquest/core";
import { TIME_OF_DAY_ICONS, TIME_OF_DAY_LABELS, TIMES_OF_DAY } from "@epicquest/shared";
import { QuestCard } from "@/components/quest-card";
import { ButtonLink, EmptyState, ProgressBar, SectionTitle } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { greeting, longDate } from "@/lib/time";

export const metadata: Metadata = { title: "Today" };

const STATUS_ORDER = { todo: 0, submitted: 1, approved: 2 } as const;
const byStatus = (a: QuestView, b: QuestView) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status];

export default async function TodayPage() {
  const actor = await requireActor();
  const db = getDb();
  const admin = isAdmin(actor);
  const [board, reviews] = await Promise.all([getDayBoard(db, actor), admin ? countReviewQueue(db, actor) : 0]);
  const { mine, open } = questsFor(board, actor.member.id);
  const finished = mine.filter((q) => q.status !== "todo").length;
  const allDone = mine.length > 0 && finished === mine.length;
  const big = actor.member.ageBand === "little";
  // Early readers get the read-aloud button too; teens and grown-ups don't need it.
  const readAloud = big || actor.member.ageBand === "kid";
  const card = { viewerId: actor.member.id, viewerIsAdmin: admin, big, readAloud };

  return (
    <div className="flex flex-col gap-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-wider text-ink-400">{longDate(guildToday(actor.guild))}</p>
        <h1 className="font-display text-4xl text-arcane-200 sm:text-5xl">
          {greeting(actor.guild.timeZone)}, {actor.member.displayName}!
        </h1>
        {mine.length > 0 && (
          <div className="mt-4 flex items-center gap-3">
            <ProgressBar value={finished} max={mine.length} tone="success" label="Quests finished today" className="h-4 flex-1" />
            <span className="shrink-0 font-extrabold text-ink-100">
              {finished}/{mine.length}
            </span>
          </div>
        )}
      </section>

      {reviews > 0 && (
        <Link
          href="/guild/approvals"
          className="flex items-center gap-3 rounded-2xl bg-gold-400/10 p-4 font-bold text-gold-300 ring-1 ring-gold-400/40 transition hover:bg-gold-400/20"
        >
          <span aria-hidden className="text-2xl">⏳</span>
          {reviews} {reviews === 1 ? "quest is" : "quests are"} waiting for your approval
          <span aria-hidden className="ml-auto">→</span>
        </Link>
      )}

      {allDone && (
        <div className="animate-pop rounded-2xl bg-gradient-to-r from-arcane-600/40 to-glow/30 p-5 text-center ring-1 ring-arcane-400/50">
          <div aria-hidden className="text-5xl">🏆</div>
          <p className="mt-1 text-xl font-extrabold">All of today&rsquo;s quests are done!</p>
          <p className="text-ink-200">Legendary. Check the shop for something to spend your gold on.</p>
        </div>
      )}

      {mine.length === 0 && open.length === 0 ? (
        <EmptyState icon="🗺️" title="No quests today">
          {admin ? (
            <>
              <p>Create a quest and it&rsquo;ll show up here.</p>
              <ButtonLink href="/guild/quests/new" className="mt-4">
                Create a quest
              </ButtonLink>
            </>
          ) : (
            "Enjoy the day off, adventurer!"
          )}
        </EmptyState>
      ) : (
        TIMES_OF_DAY.map((time) => {
          const quests = mine.filter((q) => q.timeOfDay === time).sort(byStatus);
          if (quests.length === 0) return null;
          return (
            <section key={time}>
              <SectionTitle>
                <span aria-hidden>{TIME_OF_DAY_ICONS[time]}</span> {TIME_OF_DAY_LABELS[time]}
              </SectionTitle>
              <div className="flex flex-col gap-3">
                {quests.map((q) => (
                  <QuestCard key={q.id} quest={q} {...card} />
                ))}
              </div>
            </section>
          );
        })
      )}

      {open.length > 0 && (
        <section>
          <SectionTitle>
            <span aria-hidden>📜</span> Up for grabs
          </SectionTitle>
          <p className="-mt-2 mb-3 text-sm text-ink-300">Anyone can take these. First to claim it gets it.</p>
          <div className="flex flex-col gap-3">
            {open.map((q) => (
              <QuestCard key={q.id} quest={q} {...card} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
