import Link from "next/link";

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-4 py-8">
      <Link href="/" className="font-display text-3xl text-arcane-200">
        EpicQuest
      </Link>
      {children}
    </main>
  );
}
