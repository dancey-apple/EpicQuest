"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { purchaseAction } from "@/app/(game)/actions";
import { celebrate } from "./celebrate";
import { Button, cx } from "./ui";
import { Glyph } from "./glyph";

export interface RewardCardData {
  id: string;
  title: string;
  description: string | null;
  icon: string;
  cost: number;
  stock: number | null;
  requiresApproval: boolean;
}

export function RewardCard({ reward, gold }: { reward: RewardCardData; gold: number }) {
  const [pending, start] = useTransition();
  const soldOut = reward.stock === 0;
  const short = reward.cost - gold;

  const buy = () =>
    start(async () => {
      const result = await purchaseAction(reward.id);
      if (!result.ok) return void toast.error(result.error);
      celebrate();
      toast.success(
        result.data.status === "fulfilled"
          ? `${result.data.title} is yours!`
          : `${result.data.title} requested! A grown-up will hand it over.`,
        { icon: reward.icon },
      );
    });

  return (
    <article className={cx("flex flex-col rounded-2xl bg-ink-900/85 p-4 ring-1 ring-ink-700", soldOut && "opacity-60")}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-arcane-600/30 to-glow/20 text-4xl ring-1 ring-arcane-500/30">
          <Glyph icon={reward.icon} className="size-[88%]! align-middle" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold leading-tight">{reward.title}</h3>
          {reward.description && <p className="mt-0.5 text-sm text-ink-300">{reward.description}</p>}
          {reward.stock !== null && reward.stock > 0 && <p className="mt-1 text-xs font-bold text-ink-400">{reward.stock} left</p>}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xl font-extrabold text-gold-300">
          <span aria-hidden><Glyph icon="🪙" /></span> {reward.cost}
          <span className="sr-only"> gold</span>
        </span>
        {soldOut ? (
          <span className="text-sm font-bold text-ink-400">Sold out</span>
        ) : short > 0 ? (
          <span className="text-sm font-bold text-ink-400">Need {short} more</span>
        ) : (
          <Button variant="gold" onClick={buy} disabled={pending}>
            {pending ? "…" : "Buy"}
          </Button>
        )}
      </div>
    </article>
  );
}
