import type { Metadata } from "next";
import Image from "next/image";
import { getHeroStats, listLedger } from "@epicquest/core";
import { AVATARS, MEMBER_COLORS, ROLE_LABELS, xpForLevel } from "@epicquest/shared";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { ColorPicker, EmojiPicker } from "@/components/pickers";
import { ConfirmButton } from "@/components/confirm-button";
import { Avatar, ButtonLink, buttonClass, Card, GoldChip, ProgressBar, SectionTitle, XpChip } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireActor } from "@/server/session";
import { shortDateTime } from "@/lib/time";
import { logoutAction } from "../../(auth)/actions";
import { changePasswordAction, leaveGuildAction, setMyPinAction, updateMyProfileAction } from "../actions";

export const metadata: Metadata = { title: "Hero" };

const KIND_ICONS = { quest: "⭐", redemption: "🛒", refund: "↩️", adjustment: "✨" } as const;

export default async function HeroPage() {
  const actor = await requireActor();
  const db = getDb();
  const [stats, history] = await Promise.all([
    getHeroStats(db, actor, actor.member.id),
    listLedger(db, actor, actor.member.id, 15),
  ]);
  const { member, progress } = stats;
  const grownUp = member.userId === actor.session.user.id;

  return (
    <div className="flex flex-col gap-6">
      <Card className="relative overflow-hidden p-6">
        <Image src="/img/mage.webp" alt="" width={320} height={320} className="pointer-events-none absolute -top-4 right-0 w-48 opacity-25 [mask-image:radial-gradient(circle_at_center,black_35%,transparent_70%)] sm:w-60" />
        <div className="relative flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <Avatar avatar={member.avatar} color={member.color} size="xl" className="animate-float" />
          <div className="flex-1">
            <p className="text-sm font-bold uppercase tracking-wider text-arcane-300">
              Level {progress.level} {stats.title}
            </p>
            <h1 className="font-display text-5xl text-white">{member.displayName}</h1>
            <p className="text-sm text-ink-300">
              {ROLE_LABELS[member.role]} of {actor.guild.name}
            </p>
          </div>
        </div>
        <div className="relative mt-6">
          <div className="mb-1 flex justify-between text-sm font-bold">
            <span className="text-xp-300">⭐ {stats.balance.xp} XP</span>
            <span className="text-ink-300">
              {progress.needed - progress.current} XP to level {progress.level + 1}
            </span>
          </div>
          <ProgressBar value={progress.current} max={progress.needed} label={`Progress to level ${progress.level + 1}`} className="h-4" />
          <p className="mt-1 text-right text-xs text-ink-400">Level {progress.level + 1} at {xpForLevel(progress.level + 1)} XP</p>
        </div>
        <dl className="relative mt-6 grid grid-cols-3 gap-3 text-center">
          <Stat label="Gold" value={`🪙 ${stats.balance.gold}`} />
          <Stat label="Quests done" value={`✅ ${stats.questsCompleted}`} />
          <Stat label="Day streak" value={`🔥 ${stats.streak}`} />
        </dl>
      </Card>

      <Card>
        <SectionTitle>Customize your hero</SectionTitle>
        <ActionForm action={updateMyProfileAction} className="flex flex-col gap-5">
          <Field name="displayName" label="Name">
            <Input name="displayName" defaultValue={member.displayName} maxLength={30} required />
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-ink-200">Avatar</span>
            <EmojiPicker name="avatar" options={AVATARS} defaultValue={member.avatar} label="Avatar" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-ink-200">Color</span>
            <ColorPicker name="color" options={MEMBER_COLORS} defaultValue={member.color} />
          </div>
          <FormError />
          <SubmitButton className="self-start">Save</SubmitButton>
        </ActionForm>
      </Card>

      <Card>
        <SectionTitle>Recent adventures</SectionTitle>
        {history.length === 0 ? (
          <p className="text-ink-300">Nothing yet. Finish a quest to start your story!</p>
        ) : (
          <ul className="flex flex-col divide-y divide-ink-800">
            {history.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <span aria-hidden className="text-xl">{KIND_ICONS[e.kind]}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{e.note}</div>
                  <div className="text-xs text-ink-400">{shortDateTime(e.createdAt, actor.guild.timeZone)}</div>
                </div>
                {e.xp !== 0 && <XpChip value={e.xp} />}
                {e.gold !== 0 && <GoldChip value={e.gold} className={e.gold < 0 ? "bg-ink-800 text-ink-300" : undefined} />}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {grownUp && (
        <>
          <Card>
            <SectionTitle>Grown-up PIN</SectionTitle>
            <p className="-mt-2 mb-4 text-sm text-ink-300">
              With a PIN, you can leave a kid&rsquo;s profile on a shared device by typing a PIN instead of your password.
              {member.pinHash ? " You have one set." : ""}
            </p>
            <ActionForm action={setMyPinAction} className="flex flex-wrap items-end gap-3" resetOnSuccess>
              <Field name="pin" label="New PIN (4–6 digits)" className="w-48">
                <Input name="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} pattern="\d*" />
              </Field>
              <SubmitButton name="intent" value="set" variant="secondary">
                Save PIN
              </SubmitButton>
              {member.pinHash && (
                <SubmitButton name="intent" value="clear" variant="ghost">
                  Remove PIN
                </SubmitButton>
              )}
              <div className="w-full">
                <FormError />
              </div>
            </ActionForm>
          </Card>

          <Card>
            <SectionTitle>Account</SectionTitle>
            <p className="-mt-2 mb-4 text-sm text-ink-300">Signed in as {actor.session.user.email}</p>
            <ActionForm action={changePasswordAction} className="grid gap-4 sm:grid-cols-3" resetOnSuccess>
              <Field name="current" label="Current password">
                <Input name="current" type="password" autoComplete="current-password" />
              </Field>
              <Field name="password" label="New password">
                <Input name="password" type="password" autoComplete="new-password" />
              </Field>
              <Field name="confirm" label="Confirm new password">
                <Input name="confirm" type="password" autoComplete="new-password" />
              </Field>
              <div className="flex flex-col gap-3 sm:col-span-3">
                <FormError />
                <SubmitButton variant="secondary" className="self-start">
                  Change password
                </SubmitButton>
              </div>
            </ActionForm>
            <form action={logoutAction} className="mt-6 border-t border-ink-800 pt-4">
              <button type="submit" className={buttonClass("secondary")}>
                Log out of this device
              </button>
            </form>
          </Card>

          <Card className="flex flex-col gap-4">
            <SectionTitle>Leave or delete</SectionTitle>
            {member.role === "owner" ? (
              <p className="-mt-2 text-sm text-ink-300">
                You&rsquo;re the guild master of {actor.guild.name}. To leave it, first make another grown-up the guild
                master from their page under Guild → Members, or delete the guild in Guild → Settings.
              </p>
            ) : (
              <form action={leaveGuildAction} className="flex flex-wrap items-center gap-3">
                <p className="flex-1 text-sm text-ink-300">Leave {actor.guild.name}. Your quest history stays with the guild.</p>
                <ConfirmButton message={`Leave ${actor.guild.name}? You'll need a guild master to add you back.`}>
                  Leave guild
                </ConfirmButton>
              </form>
            )}
            <div className="flex flex-wrap items-center gap-3 border-t border-ink-800 pt-4">
              <p className="flex-1 text-sm text-ink-300">Delete your account and everything only you can see.</p>
              <ButtonLink href="/account/delete" variant="danger" size="sm">
                Delete account…
              </ButtonLink>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-ink-800/80 p-3 ring-1 ring-ink-700">
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-400">{label}</dt>
      <dd className="mt-1 text-xl font-extrabold">{value}</dd>
    </div>
  );
}
