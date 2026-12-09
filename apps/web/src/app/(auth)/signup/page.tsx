import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { Card } from "@/components/ui";
import { getSession } from "@/server/session";
import { signupAction } from "../actions";

export const metadata: Metadata = { title: "Join the guild" };

export default async function SignupPage() {
  if (await getSession()) redirect("/guilds");
  return (
    <Card className="p-6">
      <h1 className="mb-1 text-2xl font-extrabold">Create your account</h1>
      <p className="mb-6 text-ink-300">
        Grown-ups sign up here. Kids get their own profiles inside your guild, with no email needed.
      </p>
      <ActionForm action={signupAction} className="flex flex-col gap-4">
        <Field name="name" label="Your name">
          <Input name="name" autoComplete="name" required maxLength={60} />
        </Field>
        <Field name="email" label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field name="password" label="Password" hint="At least 8 characters.">
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <FormError />
        <SubmitButton size="lg" pendingText="Creating account…">
          Begin your adventure
        </SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-ink-300">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-arcane-300 underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
