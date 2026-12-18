import type { Metadata } from "next";
import Link from "next/link";
import { countReviewQueue, getDayBoard, getHeroStats, guildToday, isAdmin, questsFor, type QuestView } from "@epicquest/core";
import { TIME_OF_DAY_ICONS, TIME_OF_DAY_LABELS, TIMES_OF_DAY } from "@epicquest/shared";
import { BannerChip, HeroBanner } from "@/components/hero-banner";
import { QuestCard } from "@/components/quest-card";
import { QuestRow } from "@/components/quest-row";
import { ButtonLink, cx, EmptyState, ProgressBar } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { bannerForDay } from "@/lib/banners";
import { greeting, longDate } from "@/lib/time";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Today" };

const STATUS_ORDER = { todo: 0, submitted: 1, approved: 2 } as const;
const byStatus = (a: QuestView, b: QuestView) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status];

export default async function TodayPage() {
  const actor = await requireActor();
  const db = getDb();
  const admin = isAdmin(actor);
  const [board, reviews, stats] = await Promise.all([
    getDayBoard(db, actor),
    admin ? countReviewQueue(db, actor) : 0,
    getHeroStats(db, actor, actor.member.id),
  ]);
  const { mine, open } = questsFor(board, actor.member.id);
  const finished = mine.filter((q) => q.status !== "todo").length;
  const left = mine.length - finished;
  const allDone = mine.length > 0 && left === 0;
  const big = actor.member.ageBand === "little";
  // Early readers get the read-aloud button too; teens and grown-ups don't need it.
  const readAloud = big || actor.member.ageBand === "kid";
  const viewer = { viewerId: actor.member.id, viewerIsAdmin: admin, readAloud };
  const { progress } = stats;
  const today = guildToday(actor.guild);

  return (
    <div className="flex flex-col gap-5">
      <HeroBanner
        eyebrow={longDate(today)}
        image={bannerForDay(today)}
        title={
          <>
            <span className="block text-2xl sm:text-3xl">{greeting(actor.guild.timeZone)},</span>
            {actor.member.displayName}!
          </>
        }
        chip={
          <>
            <BannerChip>
              <span aria-hidden><Glyph icon="⭐" /></span> Level {progress.level} {stats.title}
            </BannerChip>
            {mine.length > 0 && (
              <BannerChip>
                {allDone ? (
                  <>
                    <span aria-hidden><Glyph icon="🏆" /></span> Day complete
                  </>
                ) : (
                  <>
                    <span aria-hidden><Glyph icon="🗡️" /></span> {left} {left === 1 ? "quest" : "quests"} left
                  </>
                )}
              </BannerChip>
            )}
          </>
        }
        avatar={actor.member.avatar}
        color={actor.member.color}
      />

      <dl className="grid grid-cols-3 gap-3">
        <Stat icon="🔥" value={stats.streak} label="Day streak" />
        <Stat icon="⚡" value={stats.weekXp} label="XP this week" />
        <Stat icon="🪙" value={stats.balance.gold} label="Gold" />
      </dl>

      <section className="rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700" aria-label="Level progress">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-arcane-500 text-xl font-black text-white shadow-[0_0_16px_rgb(168_85_247/0.6)]">
            {progress.level}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">
              Level {progress.level} <span className="font-bold text-arcane-300">{stats.title}</span>
            </p>
            <p className="text-sm text-ink-400">
              {progress.needed - progress.current} XP to level {progress.level + 1}
            </p>
          </div>
          <span className="shrink-0 text-sm font-bold tabular-nums text-ink-300">
            {progress.current} / {progress.needed} XP
          </span>
        </div>
        <ProgressBar value={progress.current} max={progress.needed} label={`Progress to level ${progress.level + 1}`} className="mt-3 h-3" />
      </section>

      {reviews > 0 && (
        <Link
          href="/guild/approvals"
          className="flex items-center gap-3 rounded-2xl bg-gold-400/10 p-4 font-bold text-gold-300 ring-1 ring-gold-400/40 transition hover:bg-gold-400/20"
        >
          <span aria-hidden className="text-2xl"><Glyph icon="⏳" /></span>
          {reviews} {reviews === 1 ? "quest is" : "quests are"} waiting for your approval
          <span aria-hidden className="ml-auto">→</span>
        </Link>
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
        mine.length > 0 && (
          <Panel title="Today's quests" count={`${finished} / ${mine.length} done`} done={allDone}>
            {TIMES_OF_DAY.map((time) => {
              const quests = mine.filter((q) => q.timeOfDay === time).sort(byStatus);
              if (quests.length === 0) return null;
              return (
                <div key={time}>
                  <h3 className="flex items-center gap-2 bg-ink-950/50 px-4 py-1.5 text-sm font-extrabold text-ink-300">
                    <span aria-hidden><Glyph icon={TIME_OF_DAY_ICONS[time]} /></span> {TIME_OF_DAY_LABELS[time]}
                  </h3>
                  {big ? (
                    <div className="flex flex-col gap-3 p-2 sm:p-3">
                      {quests.map((q) => (
                        <QuestCard key={q.id} quest={q} {...viewer} big />
                      ))}
                    </div>
                  ) : (
                    <ul className="divide-y divide-ink-800">
                      {quests.map((q) => (
                        <QuestRow key={q.id} quest={q} {...viewer} />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </Panel>
        )
      )}

      {mine.length > 0 && <DayCard finished={finished} total={mine.length} />}

      {open.length > 0 && (
        <Panel title="Up for grabs" count={`${open.length} open`} hint="Anyone can take these. First to claim it gets it.">
          {big ? (
            <div className="flex flex-col gap-3 p-3">
              {open.map((q) => (
                <QuestCard key={q.id} quest={q} {...viewer} big />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-ink-800">
              {open.map((q) => (
                <QuestRow key={q.id} quest={q} {...viewer} />
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    // The label comes first for screen readers (dt before dd); the number shows on top.
    <div className="flex flex-col-reverse items-center rounded-2xl bg-ink-900/85 px-2 py-3 text-center ring-1 ring-ink-700">
      <dt className="mt-0.5 text-xs font-bold text-ink-300 sm:text-sm">
        <span aria-hidden><Glyph icon={icon} /></span> {label}
      </dt>
      <dd className="text-2xl font-black tabular-nums sm:text-3xl">{value}</dd>
    </div>
  );
}

function Panel({
  title,
  count,
  hint,
  done = false,
  children,
}: {
  title: string;
  count: string;
  hint?: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-ink-900/85 ring-1 ring-ink-700">
      <header className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">{title}</h2>
          {hint && <p className="text-sm text-ink-400">{hint}</p>}
        </div>
        <span
          className={cx(
            "shrink-0 rounded-full px-3 py-1 text-sm font-extrabold",
            done ? "bg-success-500/20 text-success-400" : "bg-arcane-500/20 text-arcane-200",
          )}
        >
          {count}
        </span>
      </header>
      {children}
    </section>
  );
}

/** Shows how close the day is to done, and celebrates when it is. */
function DayCard({ finished, total }: { finished: number; total: number }) {
  const done = finished === total;
  return (
    <section
      className={cx(
        "flex items-center gap-4 rounded-2xl p-4 ring-1",
        done ? "animate-pop bg-success-500/10 ring-success-500/50" : "bg-arcane-500/10 ring-arcane-400/40",
      )}
    >
      <span aria-hidden className="text-4xl"><Glyph icon={done ? "🏆" : "🎯"} /></span>
      <div className="min-w-0 flex-1">
        <p className={cx("font-extrabold", done ? "text-success-400" : "text-arcane-200")}>
          {done ? "Day complete!" : "Finish the day"}
        </p>
        <p className="text-sm text-ink-300">
          {done ? "Legendary. Check the shop for something to spend your gold on." : `Do all ${total} of today's quests to complete the day.`}
        </p>
      </div>
      <span className="shrink-0 rounded-xl px-3 py-2 text-lg font-black tabular-nums ring-1 ring-ink-600">
        {finished}/{total}
      </span>
    </section>
  );
}
