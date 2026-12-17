import type { Metadata } from "next";
import { planAccountDeletion } from "@epicquest/core";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { getDb } from "@/server/db";
import { requireSession } from "@/server/session";
import { deleteAccountAction } from "../../actions";

export const metadata: Metadata = { title: "Delete account" };

export default async function DeleteAccountPage() {
  const session = await requireSession();
  const plan = await planAccountDeletion(getDb(), session.user.id);
  const back = session.member ? "/hero" : "/guilds";

  return (
    <>
      <PageHeader title="Delete your account" subtitle={session.user.email} />
      <Card className="flex flex-col gap-4">
        <p>This deletes:</p>
        <ul className="ml-5 list-disc space-y-1 text-ink-200">
          <li>your account, and you&rsquo;re logged out everywhere</li>
          <li>your hero, quest history and gold in every guild you&rsquo;re in</li>
          {plan.deletes.map((g) => (
            <li key={g.id}>
              <strong>{g.name}</strong>, which only you run, with its quests, shop and any kids&rsquo; profiles
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-300">This can&rsquo;t be undone.</p>
      </Card>

      {plan.blockers.length > 0 ? (
        <Card className="flex flex-col gap-3 ring-gold-400/40">
          <p className="font-bold text-gold-300">First, hand over these guilds</p>
          <p className="text-ink-200">
            You&rsquo;re the guild master of {plan.blockers.map((g) => g.name).join(", ")}, and other grown-ups are still in
            {plan.blockers.length === 1 ? " it" : " them"}. Make one of them the guild master from their page under Guild →
            Members, so the guild isn&rsquo;t left without one. Then come back here.
          </p>
          <ButtonLink href={back} variant="secondary" className="self-start">
            Go back
          </ButtonLink>
        </Card>
      ) : (
        <Card>
          <ActionForm action={deleteAccountAction} className="flex flex-col gap-4">
            <Field name="password" label="Enter your password to confirm">
              <Input name="password" type="password" autoComplete="current-password" required />
            </Field>
            <FormError />
            <div className="flex flex-wrap gap-2">
              <SubmitButton variant="danger" pendingText="Deleting…">
                Delete my account forever
              </SubmitButton>
              <ButtonLink href={back} variant="ghost">
                Cancel
              </ButtonLink>
            </div>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
