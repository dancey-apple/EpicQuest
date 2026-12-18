import Image from "next/image";
import { redirect } from "next/navigation";
import { Flash } from "@/components/flash";
import { ButtonLink, Card } from "@/components/ui";
import { getSession } from "@/server/session";
import { Glyph } from "@/components/glyph";

const MODES = [
  {
    icon: "🏰",
    title: "Families",
    body: "Parents set the quests and stock the reward shop. Kids tap “Done!”, earn gold and level up, no email or typing needed.",
  },
  {
    icon: "⚔️",
    title: "Groups",
    body: "Roommates, couples and teams take turns on chores, check each other's work and share a reward shop.",
  },
  {
    icon: "🧙",
    title: "Solo",
    body: "Turn your own to-dos and habits into quests, keep a streak going and reward yourself.",
  },
];

const STEPS = [
  { icon: "📜", text: "Quests appear on the board each day: every day, some days or just once." },
  { icon: "✅", text: "Finish one and tap Done. A grown-up approves it if your guild wants that." },
  { icon: "⭐", text: "Earn XP to level up and gold to spend in the shop." },
  { icon: "🎁", text: "Trade gold for treats, screen time, privileges or real pocket money." },
];

export default async function LandingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await getSession();
  if (session) redirect(session.member ? "/today" : "/guilds");
  const params = await searchParams;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <Flash params={params} messages={{ goodbye: "Your account was deleted. Farewell, adventurer!" }} />
      <nav className="flex items-center justify-between py-5">
        <span className="font-display text-3xl text-arcane-200">EpicQuest</span>
        <div className="flex gap-2">
          <ButtonLink href="/login" variant="ghost">
            Log in
          </ButtonLink>
          <ButtonLink href="/signup">Sign up</ButtonLink>
        </div>
      </nav>

      <section className="relative overflow-hidden rounded-3xl ring-1 ring-arcane-500/40">
        <Image
          src="/img/cover.webp"
          alt="A band of adventurers charging toward a burst of magic"
          width={1600}
          height={538}
          priority
          className="h-72 w-full object-cover object-right sm:h-96"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/75 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center gap-4 p-6 sm:max-w-lg sm:p-10">
          <h1 className="font-display text-5xl leading-none text-white sm:text-7xl">Chores are now quests.</h1>
          <p className="text-lg font-semibold text-ink-100">
            Earn XP, level up and spend your gold. Productivity should be an adventure.
          </p>
          <div>
            <ButtonLink href="/signup" size="lg">
              Start your guild
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {MODES.map((m) => (
          <Card key={m.title}>
            <div aria-hidden className="mb-2 text-4xl"><Glyph icon={m.icon} /></div>
            <h2 className="text-xl font-extrabold">{m.title}</h2>
            <p className="mt-1 text-ink-300">{m.body}</p>
          </Card>
        ))}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-4xl text-arcane-200">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={i} className="flex items-start gap-3 rounded-2xl bg-ink-900/70 p-4 ring-1 ring-ink-700">
              <span aria-hidden className="text-3xl"><Glyph icon={s.icon} /></span>
              <span className="pt-1 text-ink-100">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
