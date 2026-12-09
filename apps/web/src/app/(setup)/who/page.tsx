import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listProfiles } from "@epicquest/core";
import { getDb } from "@/server/db";
import { requireSession } from "@/server/session";
import { ProfilePicker, type ProfileOption } from "./profile-picker";

export const metadata: Metadata = { title: "Who's questing?" };

export default async function WhoPage() {
  const session = await requireSession();
  if (!session.member || !session.guild) redirect("/guilds");
  const profiles = await listProfiles(getDb(), session.user.id, session.guild.id);
  const fromYoung = session.member.role === "young";

  const options: ProfileOption[] = profiles.map((p) => {
    const own = p.userId === session.user.id;
    let needs: ProfileOption["needs"] = "none";
    if (own && fromYoung) needs = p.pinHash ? "pin" : "password";
    else if (!own && fromYoung && p.pinHash) needs = "pin";
    return {
      id: p.id,
      displayName: p.displayName,
      avatar: p.avatar,
      color: p.color,
      isGrownUp: own,
      current: p.id === session.member!.id,
      needs,
    };
  });

  return (
    <div className="flex flex-col items-center gap-8 py-6 text-center">
      <div>
        <h1 className="font-display text-5xl text-arcane-200">Who&rsquo;s questing?</h1>
        <p className="mt-1 text-ink-300">{session.guild.name}</p>
      </div>
      <ProfilePicker profiles={options} />
      {!fromYoung && (
        <Link href="/guilds?pick=1" className="text-sm font-bold text-ink-300 hover:text-ink-100">
          Switch guild
        </Link>
      )}
    </div>
  );
}
