import type { Metadata } from "next";
import { getDayBoard, getGuildBalances, getStreak, isAdmin, listMembers } from "@epicquest/core";
import { levelProgress, titleForLevel } from "@epicquest/shared";
import { QuestCard } from "@/components/quest-card";
import { Avatar, Card, EmptyState, GoldChip, PageHeader, ProgressBar, SectionTitle } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";

export const metadata: Metadata = { title: "Quest Board" };

export default async function BoardPage() {
  const actor = await requireActor();
  const db = getDb();
  const [board, members, balances] = await Promise.all([
    getDayBoard(db, actor),
    listMembers(db, actor.guild.id),
    getGuildBalances(db, actor.guild.id),
  ]);
  const streaks = new Map(await Promise.all(members.map(async (m) => [m.id, await getStreak(db, m, actor.guild.timeZone)] as const)));
  const admin = isAdmin(actor);
  const open = board.filter((q) => q.assignmentMode === "open" && !q.assignee);

  const party = members
    .map((m) => {
      const quests = board.filter((q) => q.assignee?.id === m.id);
      const balance = balances.get(m.id) ?? { xp: 0, gold: 0 };
      return { member: m, quests, balance, level: levelProgress(balance.xp).level, streak: streaks.get(m.id) ?? 0 };
    })
    .sort((a, b) => b.balance.xp - a.balance.xp);

  return (
    <>
      <PageHeader title="Quest Board" subtitle={`Everyone in ${actor.guild.name}, today.`} />

      <section className="mb-8 grid gap-3 sm:grid-cols-2">
        {party.map(({ member, quests, balance, level, streak }) => {
          const finished = quests.filter((q) => q.status !== "todo").length;
          return (
            <Card key={member.id} className="flex items-center gap-4">
              <Avatar avatar={member.avatar} color={member.color} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="truncate text-lg font-extrabold">{member.displayName}</span>
                  <span className="shrink-0 text-xs font-bold text-arcane-300">
                    Lv {level} {titleForLevel(level)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <ProgressBar value={finished} max={quests.length} tone="success" label={`${member.displayName}'s quests today`} className="flex-1" />
                  <span className="text-sm font-bold text-ink-200">
                    {finished}/{quests.length}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-sm">
                  <GoldChip value={balance.gold} />
                  {streak > 1 && <span className="font-bold text-glow">🔥 {streak} day streak</span>}
                </div>
              </div>
            </Card>
          );
        })}
      </section>

      {board.length === 0 ? (
        <EmptyState icon="📜" title="The board is clear">
          No quests are scheduled for today.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-8">
          {open.length > 0 && (
            <section>
              <SectionTitle>📜 Up for grabs</SectionTitle>
              <div className="flex flex-col gap-3">
                {open.map((q) => (
                  <QuestCard key={q.id} quest={q} viewerId={actor.member.id} viewerIsAdmin={admin} />
                ))}
              </div>
            </section>
          )}
          {party
            .filter((p) => p.quests.length > 0)
            .map(({ member, quests }) => (
              <section key={member.id}>
                <SectionTitle className="flex items-center gap-2">
                  <Avatar avatar={member.avatar} color={member.color} size="sm" />
                  {member.id === actor.member.id ? "Your quests" : `${member.displayName}'s quests`}
                </SectionTitle>
                <div className="flex flex-col gap-3">
                  {quests.map((q) => (
                    <QuestCard key={q.id} quest={q} viewerId={actor.member.id} viewerIsAdmin={admin} />
                  ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </>
  );
}
