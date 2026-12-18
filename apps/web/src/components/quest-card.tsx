"use client";

import type { QuestView } from "@epicquest/core";
import { SpeakButton } from "./speak-button";
import { useQuestActions } from "./use-quest-actions";
import { Avatar, Badge, Button, cx, GoldChip, XpChip } from "./ui";
import { Glyph } from "./glyph";

export interface QuestCardProps {
  quest: QuestView;
  /** The member viewing the card. */
  viewerId: string;
  viewerIsAdmin: boolean;
  /** Bigger, simpler card for the youngest players. */
  big?: boolean;
  /** Show a button that reads the quest out loud. */
  readAloud?: boolean;
  showAssignee?: boolean;
}

export function QuestCard({ quest, viewerId, viewerIsAdmin, big = false, readAloud = big, showAssignee = false }: QuestCardProps) {
  const { pending, mine, unclaimed, done, waiting, canComplete, canClaim, canDrop, canUndo, complete, claim, drop, undo } =
    useQuestActions(quest, viewerId, viewerIsAdmin, { cheer: readAloud });
  const completeLabel = mine || unclaimed ? "Done!" : `Mark done for ${quest.assignee?.displayName ?? "them"}`;

  return (
    <article
      aria-busy={pending}
      className={cx(
        "relative flex items-center gap-4 overflow-hidden rounded-2xl bg-ink-900/85 ring-1 transition",
        // On phones the big Done button gets its own full-width row, so names don't squeeze.
        big && "flex-wrap sm:flex-nowrap",
        big ? "p-5" : "p-3.5 sm:p-4",
        done ? "opacity-70 ring-success-500/40" : waiting ? "ring-gold-400/50" : quest.overdue ? "ring-danger-400/50" : "ring-ink-700",
      )}
      style={quest.assignee ? { boxShadow: `inset 4px 0 0 ${quest.assignee.color}` } : undefined}
    >
      <div className="relative shrink-0">
        <span
          aria-hidden
          className={cx(
            "grid shrink-0 place-items-center rounded-2xl bg-ink-800 ring-1 ring-ink-700",
            big ? "size-20 text-5xl" : "size-14 text-3xl",
            done && "grayscale-[40%]",
          )}
        >
          <Glyph icon={done ? "✅" : quest.icon} className="size-[88%]! align-middle" />
        </span>
        {readAloud && (
          <SpeakButton
            text={quest.description ? `${quest.title}. ${quest.description}` : quest.title}
            size={big ? "md" : "sm"}
            className={big ? "absolute -bottom-2 -right-2" : "absolute -bottom-1.5 -right-1.5"}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className={cx("font-extrabold leading-tight", big ? "text-2xl" : "text-lg", done && "line-through decoration-2")}>
          {quest.title}
        </h3>
        {!big && quest.description && <p className="mt-0.5 line-clamp-2 text-sm text-ink-300">{quest.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <XpChip value={quest.xp} />
          <GoldChip value={quest.gold} />
          {quest.overdue && <Badge tone="danger">Overdue</Badge>}
          {unclaimed && <Badge tone="arcane">Up for grabs</Badge>}
          {waiting && <Badge tone="warning">⏳ Waiting for approval</Badge>}
          {showAssignee && quest.assignee && !mine && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-300">
              <Avatar avatar={quest.assignee.avatar} color={quest.assignee.color} size="sm" className="size-5 text-xs" />
              {quest.assignee.displayName}
            </span>
          )}
        </div>
        {quest.status === "todo" && quest.reviewNote && (
          <p className="mt-2 rounded-lg bg-gold-400/10 px-2 py-1 text-sm font-semibold text-gold-300">💬 {quest.reviewNote}</p>
        )}
      </div>

      <div className={cx("flex shrink-0 flex-col items-end gap-2", big && "w-full sm:w-auto")}>
        {canComplete && (
          <Button
            variant="success"
            size={big ? "xl" : "lg"}
            onClick={complete}
            disabled={pending}
            className={cx(!mine && !unclaimed && "h-auto py-2 text-sm", big && "w-full sm:w-auto")}
          >
            {pending ? "…" : completeLabel}
          </Button>
        )}
        {canClaim && !big && (
          <Button variant="secondary" size="sm" onClick={claim} disabled={pending}>
            Claim
          </Button>
        )}
        {canDrop && (
          <Button variant="ghost" size="sm" onClick={drop} disabled={pending}>
            Drop
          </Button>
        )}
        {canUndo && (
          <Button variant="ghost" size="sm" onClick={undo} disabled={pending}>
            Undo
          </Button>
        )}
      </div>
    </article>
  );
}
