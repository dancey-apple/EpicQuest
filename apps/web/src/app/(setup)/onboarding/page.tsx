import type { Metadata } from "next";
import { GUILD_TYPES } from "@epicquest/shared";
import { ActionForm, Field, FieldSet, FormError, Input, SubmitButton } from "@/components/forms";
import { TimeZoneInput } from "@/components/timezone-input";
import { Card, PageHeader } from "@/components/ui";
import { requireSession } from "@/server/session";
import { createGuildAction, joinGuildAction } from "../actions";
import { Glyph } from "@/components/glyph";

export const metadata: Metadata = { title: "Start your guild" };

const TYPE_INFO = {
  family: { icon: "🏰", title: "Family", body: "Parents and kids. Kids' quests are checked by a grown-up." },
  group: { icon: "⚔️", title: "Group", body: "Roommates, couples, teams. Take turns and check each other's work." },
  solo: { icon: "🧙", title: "Solo", body: "Just you, your quests and your rewards." },
} as const;

export default async function OnboardingPage() {
  const session = await requireSession();
  return (
    <>
      <PageHeader title={`Welcome, ${session.user.name}!`} subtitle="Every adventure starts with a guild. Start one, or join one you've been invited to." />
      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-extrabold">Start a guild</h2>
          <ActionForm action={createGuildAction} className="flex flex-col gap-5">
            <TimeZoneInput />
            <FieldSet name="type" legend="Who is it for?">
              <div className="grid gap-2">
                {GUILD_TYPES.map((type, i) => (
                  <label
                    key={type}
                    className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-ink-700 transition has-checked:bg-arcane-500/15 has-checked:ring-2 has-checked:ring-arcane-400"
                  >
                    <input type="radio" name="type" value={type} defaultChecked={i === 0} className="sr-only" />
                    <span aria-hidden className="text-3xl"><Glyph icon={TYPE_INFO[type].icon} /></span>
                    <span>
                      <span className="block font-extrabold">{TYPE_INFO[type].title}</span>
                      <span className="text-sm text-ink-300">{TYPE_INFO[type].body}</span>
                    </span>
                  </label>
                ))}
              </div>
            </FieldSet>
            <Field name="name" label="Guild name" hint="Like “House Apple” or “The Dish Slayers”.">
              <Input name="name" required maxLength={60} placeholder="House of Heroes" />
            </Field>
            <FormError />
            <SubmitButton size="lg" pendingText="Founding…">
              Found the guild
            </SubmitButton>
          </ActionForm>
        </Card>
        <Card className="h-fit p-6">
          <h2 className="mb-1 text-xl font-extrabold">Join a guild</h2>
          <p className="mb-4 text-sm text-ink-300">Ask the guild master for the invite code on their Members page.</p>
          <ActionForm action={joinGuildAction} className="flex flex-col gap-4">
            <Field name="code" label="Invite code">
              <Input name="code" required autoCapitalize="characters" autoComplete="off" className="font-mono uppercase tracking-widest" placeholder="ABCD2345" />
            </Field>
            <FormError />
            <SubmitButton variant="secondary" pendingText="Joining…">
              Join
            </SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
