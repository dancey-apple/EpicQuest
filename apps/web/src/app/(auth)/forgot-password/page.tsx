import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { Card } from "@/components/ui";
import { emailEnabled } from "@/server/email";
import { forgotPasswordAction } from "../actions";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  // Whether email is set up is read when the page is served, not at build time.
  await connection();
  return (
    <Card className="p-6">
      <h1 className="mb-2 text-2xl font-extrabold">Forgot your password?</h1>
      {emailEnabled() ? (
        <>
          <p className="mb-6 text-ink-300">Enter your email and we&rsquo;ll send you a link to choose a new one.</p>
          <ActionForm action={forgotPasswordAction} className="flex flex-col gap-4" resetOnSuccess>
            <Field name="email" label="Email">
              <Input name="email" type="email" autoComplete="email" required />
            </Field>
            <FormError />
            <SubmitButton size="lg" pendingText="Sending…">
              Send reset link
            </SubmitButton>
          </ActionForm>
        </>
      ) : (
        <div className="flex flex-col gap-3 text-ink-200">
          <p>This EpicQuest server isn&rsquo;t set up to send email.</p>
          <p>
            Ask whoever runs it to make you a reset link. On the server, they run:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-ink-950 p-3 text-sm ring-1 ring-ink-700">
            <code>pnpm reset-link you@example.com</code>
          </pre>
        </div>
      )}
      <p className="mt-6 text-center text-ink-300">
        <Link href="/login" className="font-bold text-arcane-300 underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </p>
    </Card>
  );
}
