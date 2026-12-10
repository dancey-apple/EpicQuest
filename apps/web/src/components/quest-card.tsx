"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import type { QuestView } from "@epicquest/core";
import type { ActionResult } from "@/server/actions";
import {
  claimQuestAction,
  completeQuestAction,
  unclaimQuestAction,
  withdrawQuestAction,
} from "@/app/(game)/actions";
import { shrinkPhoto } from "@/lib/photo";
import { celebrate } from "./celebrate";
import { sayOutLoud, SpeakButton } from "./speak-button";
import { Avatar, Badge, Button, cx, GoldChip, XpChip } from "./ui";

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

function feedback(result: ActionResult<unknown>) {
  if (!result.ok) toast.error(result.error);
  else if (result.message) toast.success(result.message);
}

export function QuestCard({ quest, viewerId, viewerIsAdmin, big = false, readAloud = big, showAssignee = false }: QuestCardProps) {
  const [pending, start] = useTransition();
  const mine = quest.assignee?.id === viewerId;
  const unclaimed = quest.assignmentMode === "open" && !quest.assignee;
  const done = quest.status === "approved";
  const waiting = quest.status === "submitted";

  const photoInput = useRef<HTMLInputElement>(null);
  // Officers' own work pays out straight away, so nobody needs to see a photo.
  const needsPhoto = quest.requirePhoto && quest.requireApproval && !viewerIsAdmin;

  const submit = async (photo?: Blob) => {
    let form: FormData | undefined;
    if (photo) {
      form = new FormData();
      form.set("photo", photo, "proof.jpg");
    }
    const result = await completeQuestAction(quest.id, form);
    if (!result.ok) return void toast.error(result.error);
    const { status, xp, gold, levelUp } = result.data;
    if (big) sayOutLoud(levelUp ? `Level up! You are now level ${levelUp.to}!` : "Great job!");
    if (levelUp) {
      celebrate("big");
      toast.success(`LEVEL UP! You reached level ${levelUp.to}!`, { icon: "🎉", duration: 6000 });
    } else if (status === "approved") {
      celebrate();
      toast.success(`Quest complete! +${xp} XP, +${gold} gold`, { icon: "⭐" });
    } else {
      toast.success("Sent for approval! Nice work.", { icon: "✨" });
    }
  };
  const complete = () => start(() => submit());

  const onPhoto = (file: File | undefined) => {
    if (!file) return;
    start(async () => {
      let photo: Blob;
      try {
        photo = await shrinkPhoto(file);
      } catch {
        return void toast.error("That photo didn't work. Try taking it again.");
      }
      await submit(photo);
    });
  };

  const act = (fn: (id: string) => Promise<ActionResult<unknown>>) => () =>
    start(async () => feedback(await fn(quest.id)));

  const canComplete = quest.status === "todo" && (mine || unclaimed || viewerIsAdmin);
  const completeLabel = mine || unclaimed ? "Done!" : `Mark done for ${quest.assignee?.displayName ?? "them"}`;

  return (
    <article
      aria-busy={pending}
      className={cx(
        "relative flex items-center gap-4 overflow-hidden rounded-2xl bg-ink-900/85 ring-1 transition",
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
          {done ? "✅" : quest.icon}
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
          {needsPhoto && quest.status === "todo" && !big && <Badge>📷 Photo needed</Badge>}
          {waiting && quest.hasProof && <Badge>📷 Photo sent</Badge>}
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

      <div className="flex shrink-0 flex-col items-end gap-2">
        {canComplete && (
          <Button
            variant="success"
            size={big ? "xl" : "lg"}
            onClick={() => (needsPhoto ? photoInput.current?.click() : complete())}
            disabled={pending}
            className={cx(!mine && !unclaimed && "h-auto py-2 text-sm")}
          >
            {pending ? "…" : needsPhoto ? <><span aria-hidden>📷</span> {completeLabel}</> : completeLabel}
          </Button>
        )}
        {canComplete && needsPhoto && (
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-label={`Photo for ${quest.title}`}
            onChange={(e) => {
              onPhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        )}
        {unclaimed && quest.status === "todo" && !big && (
          <Button variant="secondary" size="sm" onClick={act(claimQuestAction)} disabled={pending}>
            Claim
          </Button>
        )}
        {mine && quest.assignmentMode === "open" && quest.status === "todo" && (
          <Button variant="ghost" size="sm" onClick={act(unclaimQuestAction)} disabled={pending}>
            Drop
          </Button>
        )}
        {waiting && (mine || viewerIsAdmin) && (
          <Button variant="ghost" size="sm" onClick={act(withdrawQuestAction)} disabled={pending}>
            Undo
          </Button>
        )}
      </div>
    </article>
  );
}
