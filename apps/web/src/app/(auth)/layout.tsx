import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" className="text-center font-display text-5xl text-arcane-200 drop-shadow-[0_0_18px_rgb(168_85_247/0.6)]">
        EpicQuest
      </Link>
      {children}
    </main>
  );
}
