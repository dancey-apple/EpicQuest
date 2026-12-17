import type { Metadata } from "next";
import { isPasswordResetValid } from "@epicquest/core";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { ButtonLink, Card } from "@/components/ui";
import { getDb } from "@/server/db";
import { resetPasswordAction } from "../../actions";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = await isPasswordResetValid(getDb(), token);

  return (
    <Card className="p-6">
      <h1 className="mb-2 text-2xl font-extrabold">Choose a new password</h1>
      {valid ? (
        <>
          <p className="mb-6 text-ink-300">You&rsquo;ll be logged out on every other device.</p>
          <ActionForm action={resetPasswordAction.bind(null, token)} className="flex flex-col gap-4">
            <Field name="password" label="New password" hint="At least 8 characters.">
              <Input name="password" type="password" autoComplete="new-password" required />
            </Field>
            <Field name="confirm" label="Confirm new password">
              <Input name="confirm" type="password" autoComplete="new-password" required />
            </Field>
            <FormError />
            <SubmitButton size="lg" pendingText="Saving…">
              Save and log in
            </SubmitButton>
          </ActionForm>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-ink-200">This link has expired or was already used. Reset links work once, for an hour.</p>
          <ButtonLink href="/forgot-password" variant="secondary" className="self-start">
            Get a new link
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}
