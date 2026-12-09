"use client";

import { Button, EmptyState } from "@/components/ui";

export default function GameError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState icon="🐉" title="A dragon ate that page">
      <p>Something went wrong. Try again, and if it keeps happening, head back to Today.</p>
      <div className="mt-4 flex justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <a href="/today" className="inline-flex h-11 items-center rounded-xl px-4 font-bold text-ink-200 hover:bg-ink-800">
          Back to Today
        </a>
      </div>
    </EmptyState>
  );
}
