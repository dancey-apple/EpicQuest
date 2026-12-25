import Link from "next/link";
import { countReviewQueue, getBalance, isAdmin, listRedemptions } from "@epicquest/core";
import { levelProgress } from "@epicquest/shared";
import { BottomNav, SideNav, type NavItem } from "@/components/nav-links";
import { Avatar, GoldChip } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";

export default async function GameLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  const db = getDb();
  const admin = isAdmin(actor);
  const canReview = admin || (actor.guild.type === "group" && actor.member.role === "member");
  const [balance, reviews, requests] = await Promise.all([
    getBalance(db, actor.member.id),
    canReview ? countReviewQueue(db, actor) : 0,
    admin ? listRedemptions(db, actor, { status: "pending" }).then((r) => r.length) : 0,
  ]);
  const { level } = levelProgress(balance.xp);

  const items: NavItem[] = [
    { href: "/today", label: "Today", icon: "🗡️" },
    { href: "/board", label: "Board", icon: "📜" },
    { href: "/shop", label: "Shop", icon: "🛒" },
    { href: "/hero", label: "Hero", icon: actor.member.avatar },
  ];
  if (canReview) items.push({ href: "/guild", label: "Guild", icon: "🏰", badge: reviews + requests });

  return (
    <div className="md:pl-64">
      <aside className="fixed bottom-0 left-0 top-[env(safe-area-inset-top)] z-20 hidden w-64 flex-col gap-6 border-r border-ink-800 bg-ink-950/80 p-4 backdrop-blur md:flex">
        <Link href="/today" className="px-3 font-display text-4xl text-arcane-200 drop-shadow-[0_0_14px_rgb(168_85_247/0.5)]">
          EpicQuest
        </Link>
        <SideNav items={items} />
        <Link href="/who" className="mt-auto flex items-center gap-3 rounded-2xl p-3 ring-1 ring-ink-700 transition hover:bg-ink-800">
          <Avatar avatar={actor.member.avatar} color={actor.member.color} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{actor.member.displayName}</span>
            <span className="block truncate text-xs text-ink-400">{actor.guild.name}</span>
          </span>
          <span className="text-xs font-bold text-arcane-300">Switch</span>
        </Link>
      </aside>

      <header className="sticky top-[env(safe-area-inset-top)] z-20 border-b border-ink-800/80 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2.5">
          <span className="font-display text-2xl text-arcane-200 md:hidden">EpicQuest</span>
          <span className="hidden truncate text-sm font-bold text-ink-300 md:block">{actor.guild.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="rounded-full bg-arcane-500/20 px-2 py-0.5 text-sm font-extrabold text-arcane-200" title="Level">
              Lv {level}
            </span>
            <GoldChip value={balance.gold} />
            <Link href="/who" aria-label={`Playing as ${actor.member.displayName}. Switch profile`} className="md:hidden">
              <Avatar avatar={actor.member.avatar} color={actor.member.color} size="sm" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-32 pt-6 md:pb-12">{children}</main>
      <BottomNav items={items} />
    </div>
  );
}
