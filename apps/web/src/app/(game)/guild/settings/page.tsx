import type { Metadata } from "next";
import { CURRENCIES } from "@epicquest/shared";
import { ActionForm, Field, FormError, Input, Select, SubmitButton } from "@/components/forms";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { requireAdminActor } from "@/server/session";
import { deleteGuildAction, updateSettingsAction } from "../actions";

export const metadata: Metadata = { title: "Guild settings" };

export default async function SettingsPage() {
  const actor = await requireAdminActor();
  const g = actor.guild;
  const zones = Intl.supportedValuesOf("timeZone");
  if (!zones.includes(g.timeZone)) zones.unshift(g.timeZone);

  return (
    <>
      <PageHeader title="Guild settings" />
      <ActionForm action={updateSettingsAction} className="flex flex-col gap-6">
        <Card className="flex flex-col gap-5">
          <Field name="name" label="Guild name">
            <Input name="name" defaultValue={g.name} required maxLength={60} />
          </Field>
          <Field name="timeZone" label="Time zone" hint="Decides when a new day of quests begins.">
            <Select name="timeZone" defaultValue={g.timeZone}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="requireApproval" defaultChecked={g.requireApproval} className="mt-1 size-5 accent-arcane-500" />
            <span>
              <span className="block font-bold">Check finished quests before paying out</span>
              <span className="text-sm text-ink-300">
                The default for new quests. Each quest can override it. Officers&rsquo; own quests never wait.
              </span>
            </span>
          </label>
        </Card>

        <Card className="flex flex-col gap-5">
          <div>
            <SectionTitle>💵 Cash-outs</SectionTitle>
            <p className="-mt-2 text-sm text-ink-300">
              Let members trade gold for real money. EpicQuest never handles money: it keeps a list of what you owe, and you mark each one paid.
            </p>
          </div>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="cashOut" defaultChecked={g.goldPerUnit !== null} className="size-5 accent-arcane-500" />
            <span className="font-bold">Allow cash-outs</span>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <Field name="goldPerUnit" label="Gold per 1 unit of money" hint="For example, 100 gold = $1.">
              <Input name="goldPerUnit" type="number" inputMode="numeric" min={1} defaultValue={g.goldPerUnit ?? 100} />
            </Field>
            <Field name="currency" label="Currency">
              <Select name="currency" defaultValue={g.currency}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        <FormError />
        <SubmitButton size="lg" className="self-start">
          Save settings
        </SubmitButton>
      </ActionForm>

      {actor.member.role === "owner" && (
        <Card className="mt-10 flex flex-col gap-4 ring-danger-500/40">
          <div>
            <SectionTitle>Delete this guild</SectionTitle>
            <p className="-mt-2 text-sm text-ink-300">
              Deletes the guild and everything in it: quests, history, the shop, and kids&rsquo; profiles. Grown-ups keep
              their own accounts. This can&rsquo;t be undone. To keep the guild going without you, make another grown-up
              the guild master from their page under Members.
            </p>
          </div>
          <ActionForm action={deleteGuildAction} className="flex flex-col gap-3">
            <Field name="confirm" label={<>Type <strong className="text-ink-50">{g.name}</strong> to confirm</>}>
              <Input name="confirm" autoComplete="off" required />
            </Field>
            <FormError />
            <SubmitButton variant="danger" className="self-start" pendingText="Deleting…">
              Delete guild forever
            </SubmitButton>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
