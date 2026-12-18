import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { countReviewQueue, formatMoney, isAdmin, listMembers, listRedemptions, listRewards, listTemplates, outstandingCash } from "@epicquest/core";
import { GUILD_TYPE_LABELS } from "@epicquest/shared";
import { PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Guild" };

export default async function GuildHubPage() {
  const actor = await requireActor();
  const admin = isAdmin(actor);
  if (!admin && !(actor.guild.type === "group" && actor.member.role === "member")) redirect("/today");
  if (!admin) redirect("/guild/approvals");

  const db = getDb();
  const [reviews, requests, quests, members, rewards, owed] = await Promise.all([
    countReviewQueue(db, actor),
    listRedemptions(db, actor, { status: "pending" }),
    listTemplates(db, actor),
    listMembers(db, actor.guild.id),
    listRewards(db, actor),
    outstandingCash(db, actor),
  ]);
  const waiting = reviews + requests.length;

  const tiles = [
    {
      href: "/guild/approvals",
      icon: "⏳",
      title: "Approvals",
      body: waiting ? `${waiting} waiting for you` : "All caught up",
      highlight: waiting > 0,
    },
    { href: "/guild/quests", icon: "📜", title: "Quests", body: `${quests.length} active ${quests.length === 1 ? "quest" : "quests"}` },
    { href: "/guild/members", icon: "🛡️", title: "Members", body: `${members.length} ${members.length === 1 ? "member" : "members"}` },
    { href: "/guild/rewards", icon: "🎁", title: "Reward shop", body: `${rewards.length} ${rewards.length === 1 ? "reward" : "rewards"}` },
    { href: "/guild/settings", icon: "⚙️", title: "Settings", body: "Name, approval, cash-outs" },
  ];

  return (
    <>
      <PageHeader title={actor.guild.name} subtitle={`${GUILD_TYPE_LABELS[actor.guild.type]} guild`} />
      {owed > 0 && (
        <p className="mb-4 rounded-2xl bg-gold-400/10 p-4 font-bold text-gold-300 ring-1 ring-gold-400/40">
          💵 You owe {formatMoney(owed, actor.guild.currency)} in cash-outs. Mark them paid under Approvals.
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              className={`flex items-center gap-4 rounded-2xl bg-ink-900/80 p-5 ring-1 transition hover:ring-2 hover:ring-arcane-400 ${t.highlight ? "ring-gold-400/60" : "ring-ink-700"}`}
            >
              <span aria-hidden className="text-4xl"><Glyph icon={t.icon} /></span>
              <span>
                <span className="block text-lg font-extrabold">{t.title}</span>
                <span className={t.highlight ? "font-bold text-gold-300" : "text-ink-300"}>{t.body}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
