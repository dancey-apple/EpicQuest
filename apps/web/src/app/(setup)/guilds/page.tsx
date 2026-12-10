import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { listMemberships } from "@epicquest/core";
import { GUILD_TYPE_LABELS, ROLE_LABELS } from "@epicquest/shared";
import { Flash } from "@/components/flash";
import { Avatar, ButtonLink, buttonClass, PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireSession } from "@/server/session";
import { logoutAction } from "../../(auth)/actions";
import { enterGuildAction } from "../actions";

export const metadata: Metadata = { title: "Your guilds" };

const TYPE_ICONS = { family: "🏰", group: "⚔️", solo: "🧙" } as const;

export default async function GuildsPage({
  searchParams,
}: {
  searchParams: Promise<{ pick?: string; left?: string; deleted?: string; reset?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const { pick } = params;
  if (session.member && !pick) redirect("/today");
  const memberships = await listMemberships(getDb(), session.user.id);
  if (memberships.length === 0) redirect("/onboarding");

  return (
    <>
      <Flash params={params} messages={{ left: "You left the guild.", deleted: "The guild was deleted.", reset: "Password changed. Welcome back!" }} />
      <PageHeader title="Your guilds" subtitle="Pick where you're questing today." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {memberships.map(({ guild, member }) => (
          <li key={guild.id}>
            <form action={enterGuildAction}>
              <input type="hidden" name="guildId" value={guild.id} />
              <button
                type="submit"
                className="flex w-full items-center gap-4 rounded-2xl bg-ink-900/80 p-4 text-left ring-1 ring-ink-700 transition hover:ring-2 hover:ring-arcane-400"
              >
                <span aria-hidden className="text-4xl">{TYPE_ICONS[guild.type]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-extrabold">{guild.name}</span>
                  <span className="text-sm text-ink-300">
                    {GUILD_TYPE_LABELS[guild.type]} · {ROLE_LABELS[member.role]}
                  </span>
                </span>
                <Avatar avatar={member.avatar} color={member.color} size="sm" />
              </button>
            </form>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/onboarding" variant="secondary">
          Start or join another guild
        </ButtonLink>
        <form action={logoutAction}>
          <button type="submit" className={buttonClass("ghost")}>
            Log out
          </button>
        </form>
      </div>
    </>
  );
}
