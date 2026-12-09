import type { Metadata } from "next";
import Link from "next/link";
import { getGuildBalances, listMembers } from "@epicquest/core";
import { AGE_BAND_LABELS, AGE_BANDS, AVATARS, levelProgress, MEMBER_COLORS, ROLE_LABELS } from "@epicquest/shared";
import { Flash } from "@/components/flash";
import { ActionForm, Field, FormError, Input, Select, SubmitButton } from "@/components/forms";
import { ColorPicker, EmojiPicker } from "@/components/pickers";
import { Avatar, buttonClass, ButtonLink, Card, GoldChip, PageHeader, SectionTitle } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { addYoungMemberAction, regenerateInviteAction } from "../actions";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const actor = await requireAdminActor();
  const db = getDb();
  const [members, balances] = await Promise.all([listMembers(db, actor.guild.id), getGuildBalances(db, actor.guild.id)]);
  const params = await searchParams;
  const solo = actor.guild.type === "solo";
  const family = actor.guild.type === "family";
  const usedColors = new Set(members.map((m) => m.color));
  const nextColor = MEMBER_COLORS.find((c) => !usedColors.has(c));

  return (
    <>
      <Flash params={params} messages={{ removed: "Member removed." }} />
      <PageHeader
        title="Members"
        subtitle={params.welcome ? "Your guild is ready! Add the people who'll be questing." : `Everyone in ${actor.guild.name}.`}
        action={params.welcome ? <ButtonLink href="/guild/quests/new?welcome=1">Next: add quests →</ButtonLink> : undefined}
      />

      <ul className="mb-8 grid gap-3 sm:grid-cols-2">
        {members.map((m) => {
          const balance = balances.get(m.id) ?? { xp: 0, gold: 0 };
          return (
            <li key={m.id}>
              <Link href={`/guild/members/${m.id}`} className="flex items-center gap-4 rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700 transition hover:ring-2 hover:ring-arcane-400">
                <Avatar avatar={m.avatar} color={m.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-extrabold">{m.displayName}</div>
                  <div className="text-sm text-ink-300">
                    {ROLE_LABELS[m.role]}
                    {m.ageBand ? ` · ${AGE_BAND_LABELS[m.ageBand]}` : ""}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-sm">
                    <span className="font-bold text-arcane-300">Lv {levelProgress(balance.xp).level}</span>
                    <GoldChip value={balance.gold} />
                    {m.pinHash && <span title="Has a PIN" aria-label="Has a PIN">🔒</span>}
                  </div>
                </div>
                <span aria-hidden className="text-ink-500">›</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {!solo && (
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <Card>
            <SectionTitle>{family ? "Add a kid" : "Add a young member"}</SectionTitle>
            <p className="-mt-2 mb-4 text-sm text-ink-300">
              Kids don&rsquo;t need an email. They pick their face on this device to play. A PIN stops siblings from playing as each other.
            </p>
            <ActionForm action={addYoungMemberAction} className="flex flex-col gap-5" resetOnSuccess>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="displayName" label="Name">
                  <Input name="displayName" required maxLength={30} autoComplete="off" />
                </Field>
                <Field name="ageBand" label="Age">
                  <Select name="ageBand" defaultValue="kid">
                    {AGE_BANDS.map((b) => (
                      <option key={b} value={b}>
                        {AGE_BAND_LABELS[b]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-ink-200">Avatar</span>
                <EmojiPicker name="avatar" options={AVATARS} defaultValue={AVATARS[4]} label="Avatar" />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-ink-200">Color</span>
                <ColorPicker name="color" options={MEMBER_COLORS} defaultValue={nextColor} />
              </div>
              <Field name="pin" label="PIN (optional, 4–6 digits)" className="sm:w-56">
                <Input name="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} />
              </Field>
              <FormError />
              <SubmitButton className="self-start" pendingText="Adding…">
                Add to guild
              </SubmitButton>
            </ActionForm>
          </Card>

          <Card className="h-fit">
            <SectionTitle>Invite a grown-up</SectionTitle>
            <p className="-mt-2 mb-4 text-sm text-ink-300">
              {family
                ? "A co-parent, grandparent or sitter can join with their own account. Have them sign up and enter this code."
                : "Roommates and teammates sign up, then enter this code to join."}
            </p>
            <p className="rounded-xl bg-ink-950 py-4 text-center font-mono text-3xl font-bold tracking-[0.3em] text-arcane-200 ring-1 ring-ink-700">
              {actor.guild.inviteCode}
            </p>
            <form action={regenerateInviteAction} className="mt-3">
              <button type="submit" className={buttonClass("ghost", "sm")}>
                Make a new code (the old one stops working)
              </button>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
