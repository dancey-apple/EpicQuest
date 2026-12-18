"use client";

import type { QuestView } from "@epicquest/core";
import { SpeakButton } from "./speak-button";
import { useQuestActions } from "./use-quest-actions";
import { Avatar, Badge, cx } from "./ui";
import { Glyph } from "./glyph";

/**
 * A compact quest line: picture, name, reward and a big check button. Many
 * quests fit on one screen, like a game's mission list.
 */
export function QuestRow({
  quest,
  viewerId,
  viewerIsAdmin,
  readAloud = false,
  showAssignee = false,
}: {
  quest: QuestView;
  viewerId: string;
  viewerIsAdmin: boolean;
  readAloud?: boolean;
  showAssignee?: boolean;
}) {
  const { pending, mine, unclaimed, done, waiting, canComplete, canClaim, canDrop, canUndo, complete, claim, drop, undo } =
    useQuestActions(quest, viewerId, viewerIsAdmin, { cheer: readAloud });
  const forSomeoneElse = !mine && !unclaimed;
  const checkLabel = forSomeoneElse ? `Mark ${quest.title} done for ${quest.assignee?.displayName ?? "them"}` : `Mark ${quest.title} done`;

  return (
    <li
      aria-busy={pending}
      className={cx(
        "flex items-center gap-3 px-3 py-3 transition sm:px-4",
        done && "bg-ink-950/40",
        waiting && "bg-gold-400/[0.06]",
      )}
    >
      <div className="relative shrink-0">
        <span
          aria-hidden
          className={cx(
            "grid size-12 place-items-center rounded-xl bg-ink-800 text-2xl ring-1 ring-ink-700",
            done && "opacity-60 grayscale-[50%]",
          )}
        >
          <Glyph icon={quest.icon} className="size-[88%]! align-middle" />
        </span>
        {readAloud && (
          <SpeakButton
            text={quest.description ? `${quest.title}. ${quest.description}` : quest.title}
            size="sm"
            className="absolute -bottom-1.5 -right-1.5"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={cx(
            "truncate font-extrabold leading-tight",
            done ? "text-ink-400 line-through decoration-ink-500 decoration-2" : "text-ink-50",
          )}
        >
          {quest.title}
        </h3>
        {quest.description && !done && <p className="truncate text-sm text-ink-400">{quest.description}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 empty:hidden">
          {quest.overdue && <Badge tone="danger">Overdue</Badge>}
          {waiting && <Badge tone="warning">⏳ Waiting for approval</Badge>}
          {unclaimed && quest.status === "todo" && <Badge tone="arcane">Up for grabs</Badge>}
          {showAssignee && quest.assignee && !mine && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-300">
              <Avatar avatar={quest.assignee.avatar} color={quest.assignee.color} size="sm" className="size-5 text-xs" />
              {quest.assignee.displayName}
            </span>
          )}
          {canClaim && (
            <button type="button" onClick={claim} disabled={pending} className="rounded-full px-2 py-0.5 text-xs font-extrabold text-arcane-300 ring-1 ring-arcane-400/50 hover:bg-arcane-500/20">
              Claim
            </button>
          )}
          {canDrop && (
            <button type="button" onClick={drop} disabled={pending} className="rounded-full px-2 py-0.5 text-xs font-bold text-ink-300 hover:text-ink-50">
              Drop
            </button>
          )}
          {canUndo && (
            <button type="button" onClick={undo} disabled={pending} className="rounded-full px-2 py-0.5 text-xs font-bold text-ink-300 underline-offset-2 hover:text-ink-50 hover:underline">
              Undo
            </button>
          )}
        </div>
        {quest.status === "todo" && quest.reviewNote && (
          <p className="mt-1.5 rounded-lg bg-gold-400/10 px-2 py-1 text-sm font-semibold text-gold-300">💬 {quest.reviewNote}</p>
        )}
      </div>

      <div className={cx("flex shrink-0 flex-col items-end text-sm font-extrabold leading-tight", done && "opacity-60")}>
        <span className="text-xp-300">+{quest.xp} XP</span>
        {quest.gold > 0 && <span className="text-gold-300">+{quest.gold} <Glyph icon="🪙" /></span>}
      </div>

      {canComplete ? (
        <button
          type="button"
          onClick={complete}
          disabled={pending}
          aria-label={checkLabel}
          title={forSomeoneElse ? `Mark done for ${quest.assignee?.displayName ?? "them"}` : "Done!"}
          className={cx(
            "group grid size-12 shrink-0 place-items-center rounded-xl text-2xl font-black ring-2 transition active:scale-90",
            forSomeoneElse
              ? "text-ink-300 ring-ink-500 hover:bg-ink-700"
              : "text-success-400 ring-success-500/70 hover:bg-success-500/15",
            pending && "animate-pulse",
          )}
        >
          <span aria-hidden className={cx(!pending && "opacity-0 transition-opacity group-hover:opacity-60")}>✓</span>
        </button>
      ) : (
        <span
          aria-label={done ? "Done" : waiting ? "Waiting for approval" : undefined}
          role={done || waiting ? "img" : undefined}
          className={cx(
            "grid size-12 shrink-0 place-items-center rounded-xl text-2xl font-black",
            done && "bg-success-500 text-ink-950",
            waiting && "bg-gold-400/20 text-gold-300 ring-2 ring-gold-400/60",
            !done && !waiting && "ring-2 ring-ink-700",
          )}
        >
          <span aria-hidden>{done ? "✓" : waiting ? "⏳" : ""}</span>
        </span>
      )}
    </li>
  );
}
