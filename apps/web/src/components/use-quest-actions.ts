"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { QuestView } from "@epicquest/core";
import type { ActionResult } from "@/server/actions";
import { claimQuestAction, completeQuestAction, unclaimQuestAction, withdrawQuestAction } from "@/app/(game)/actions";
import { celebrate } from "./celebrate";
import { sayOutLoud } from "./speak-button";

function feedback(result: ActionResult<unknown>) {
  if (!result.ok) toast.error(result.error);
  else if (result.message) toast.success(result.message);
}

/**
 * What a viewer can do with a quest, and the actions with their toasts and
 * confetti. Shared by the big quest card and the compact quest row.
 */
export function useQuestActions(quest: QuestView, viewerId: string, viewerIsAdmin: boolean, { cheer = false } = {}) {
  const [pending, start] = useTransition();
  const mine = quest.assignee?.id === viewerId;
  const unclaimed = quest.assignmentMode === "open" && !quest.assignee;

  const complete = () =>
    start(async () => {
      const result = await completeQuestAction(quest.id);
      if (!result.ok) return void toast.error(result.error);
      const { status, xp, gold, levelUp } = result.data;
      if (cheer) sayOutLoud(levelUp ? `Level up! You are now level ${levelUp.to}!` : "Great job!");
      if (levelUp) {
        celebrate("big");
        toast.success(`LEVEL UP! You reached level ${levelUp.to}!`, { icon: "🎉", duration: 6000 });
      } else if (status === "approved") {
        celebrate();
        toast.success(`Quest complete! +${xp} XP, +${gold} gold`, { icon: "⭐" });
      } else {
        toast.success("Sent for approval! Nice work.", { icon: "✨" });
      }
    });

  const act = (fn: (id: string) => Promise<ActionResult<unknown>>) => () => start(async () => feedback(await fn(quest.id)));

  return {
    pending,
    mine,
    unclaimed,
    done: quest.status === "approved",
    waiting: quest.status === "submitted",
    canComplete: quest.status === "todo" && (mine || unclaimed || viewerIsAdmin),
    canClaim: unclaimed && quest.status === "todo",
    canDrop: mine && quest.assignmentMode === "open" && quest.status === "todo",
    canUndo: quest.status === "submitted" && (mine || viewerIsAdmin),
    complete,
    claim: act(claimQuestAction),
    drop: act(unclaimQuestAction),
    undo: act(withdrawQuestAction),
  };
}
