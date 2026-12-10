import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, Field, FormError, Input, SubmitButton } from "@/components/forms";
import { Card } from "@/components/ui";
import { getSession } from "@/server/session";
import { loginAction } from "../actions";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/guilds");
  return (
    <Card className="p-6">
      <h1 className="mb-6 text-2xl font-extrabold">Welcome back, adventurer</h1>
      <ActionForm action={loginAction} className="flex flex-col gap-4">
        <Field name="email" label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field name="password" label="Password">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Link href="/forgot-password" className="-mt-2 self-end text-sm font-bold text-arcane-300 underline-offset-4 hover:underline">
          Forgot your password?
        </Link>
        <FormError />
        <SubmitButton size="lg" pendingText="Logging in…">
          Log in
        </SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-ink-300">
        New here?{" "}
        <Link href="/signup" className="font-bold text-arcane-300 underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </Card>
  );
}
