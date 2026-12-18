import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DomainError, getHeroStats } from "@epicquest/core";
import { AGE_BAND_LABELS, AGE_BANDS, MEMBER_COLORS, ROLE_LABELS } from "@epicquest/shared";
import { ConfirmButton } from "@/components/confirm-button";
import { ActionForm, Field, FormError, Input, Select, SubmitButton } from "@/components/forms";
import { ColorPicker } from "@/components/pickers";
import { AvatarBuilder } from "@/components/avatar-builder";
import { Avatar, buttonClass, Card, GoldChip, PageHeader, SectionTitle, XpChip } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireAdminActor } from "@/server/session";
import { Flash } from "@/components/flash";
import {
  adjustBalanceAction,
  removeMemberAction,
  setMemberAvatarAction,
  setMemberPinAction,
  setRoleAction,
  transferOwnershipAction,
  updateMemberAction,
} from "../../actions";

export const metadata: Metadata = { title: "Member" };

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requireAdminActor();
  const { id } = await params;
  const flags = await searchParams;
  const stats = await getHeroStats(getDb(), actor, id).catch((e) => {
    if (e instanceof DomainError) notFound();
    throw e;
  });
  const { member } = stats;
  if (member.archivedAt) notFound();
  const young = member.role === "young";
  const self = member.id === actor.member.id;
  const owner = actor.member.role === "owner";
  const canRemove = !self && member.role !== "owner" && (member.role !== "admin" || owner);
  const canHandOver = owner && !self && !young && !!member.userId;

  return (
    <div className="flex flex-col gap-6">
      <Flash params={flags} messages={{ master: `${member.displayName} is now the guild master.` }} />
      <PageHeader
        title={
          <span className="flex items-center gap-4">
            <Avatar avatar={member.avatar} color={member.color} size="lg" /> {member.displayName}
          </span>
        }
        subtitle={`${ROLE_LABELS[member.role]} · Level ${stats.progress.level} ${stats.title} · ${stats.questsCompleted} quests done`}
      />

      <Card>
        <SectionTitle>Profile</SectionTitle>
        <ActionForm action={updateMemberAction.bind(null, member.id)} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="displayName" label="Name">
              <Input name="displayName" defaultValue={member.displayName} required maxLength={30} />
            </Field>
            {young && (
              <Field name="ageBand" label="Age" hint="Little ones get bigger buttons and fewer words.">
                <Select name="ageBand" defaultValue={member.ageBand ?? "kid"}>
                  {AGE_BANDS.map((b) => (
                    <option key={b} value={b}>
                      {AGE_BAND_LABELS[b]}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-ink-200">Color</span>
            <ColorPicker name="color" options={MEMBER_COLORS} defaultValue={member.color} />
          </div>
          <FormError />
          <SubmitButton className="self-start">Save profile</SubmitButton>
        </ActionForm>
      </Card>

      <Card>
        <SectionTitle>{self ? "Your hero" : `${member.displayName}'s hero`}</SectionTitle>
        <AvatarBuilder initial={member.avatar} save={setMemberAvatarAction.bind(null, member.id)} />
      </Card>

      {young && (
        <Card>
          <SectionTitle>PIN</SectionTitle>
          <p className="-mt-2 mb-4 text-sm text-ink-300">
            {member.pinHash ? `${member.displayName} has a PIN.` : `${member.displayName} has no PIN, so anyone on the device can play as them.`}
          </p>
          <ActionForm action={setMemberPinAction.bind(null, member.id)} className="flex flex-wrap items-end gap-3" resetOnSuccess>
            <Field name="pin" label="New PIN (4–6 digits)" className="w-48">
              <Input name="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} />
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
      )}

      <Card>
        <SectionTitle>Bonus or correction</SectionTitle>
        <p className="-mt-2 mb-4 flex flex-wrap items-center gap-2 text-sm text-ink-300">
          Currently <XpChip value={stats.balance.xp} /> <GoldChip value={stats.balance.gold} />. Use negative numbers to take some away.
        </p>
        <ActionForm action={adjustBalanceAction.bind(null, member.id)} className="grid gap-4 sm:grid-cols-[1fr_1fr_2fr]" resetOnSuccess>
          <Field name="xp" label="⭐ XP">
            <Input name="xp" type="number" inputMode="numeric" defaultValue={0} />
          </Field>
          <Field name="gold" label="🪙 Gold">
            <Input name="gold" type="number" inputMode="numeric" defaultValue={0} />
          </Field>
          <Field name="note" label="Reason">
            <Input name="note" maxLength={120} placeholder="Helped a neighbor" />
          </Field>
          <div className="flex flex-col gap-3 sm:col-span-3">
            <FormError />
            <SubmitButton variant="secondary" className="self-start">
              Apply
            </SubmitButton>
          </div>
        </ActionForm>
      </Card>

      {(canRemove || (owner && !self && !young)) && (
        <Card className="flex flex-col gap-4">
          <SectionTitle>Membership</SectionTitle>
          {owner && !self && !young && member.role !== "owner" && (
            <form action={setRoleAction.bind(null, member.id)} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="role" value={member.role === "admin" ? "member" : "admin"} />
              <p className="flex-1 text-ink-300">
                {member.role === "admin"
                  ? "Officers can manage quests, members and the shop."
                  : "Make them an officer so they can manage quests, members and the shop."}
              </p>
              <button type="submit" className={buttonClass("secondary", "sm")}>
                {member.role === "admin" ? "Make adventurer" : "Make officer"}
              </button>
            </form>
          )}
          {canHandOver && (
            <form action={transferOwnershipAction.bind(null, member.id)} className="flex flex-wrap items-center gap-3">
              <p className="flex-1 text-ink-300">
                Make {member.displayName} the guild master. You&rsquo;ll become an officer.
              </p>
              <ConfirmButton
                variant="secondary"
                message={`Make ${member.displayName} the guild master? Only they will be able to undo this.`}
              >
                Hand over guild
              </ConfirmButton>
            </form>
          )}
          {canRemove && (
            <form action={removeMemberAction.bind(null, member.id)} className="flex flex-wrap items-center gap-3">
              <p className="flex-1 text-ink-300">Remove from the guild. Their history is kept.</p>
              <ConfirmButton message={`Remove ${member.displayName} from the guild?`}>Remove</ConfirmButton>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
