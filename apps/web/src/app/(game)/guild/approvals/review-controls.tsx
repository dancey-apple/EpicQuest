"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { celebrate } from "@/components/celebrate";
import { Button, inputClass } from "@/components/ui";
import { resolveRequestAction, reviewQuestAction } from "../actions";

export function ReviewControls({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const review = (decision: "approve" | "reject") =>
    start(async () => {
      const result = await reviewQuestAction(id, decision, decision === "reject" ? note : undefined);
      if (!result.ok) return void toast.error(result.error);
      if (decision === "approve") {
        celebrate(result.data.levelUp ? "big" : "small");
        toast.success(result.data.levelUp ? `Approved, and ${name} reached level ${result.data.levelUp.to}!` : `Approved! ${name} got paid.`);
      } else {
        toast.success(`Sent back to ${name}.`);
      }
    });

  if (rejecting) {
    return (
      <div className="flex w-full flex-col gap-2 sm:w-72">
        <input
          className={inputClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What still needs doing? (optional)"
          maxLength={200}
          aria-label="Note for the adventurer"
          autoFocus
        />
        <div className="flex gap-2">
          <Button variant="danger" size="sm" onClick={() => review("reject")} disabled={pending}>
            Send back
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setRejecting(false)} disabled={pending}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <Button variant="success" onClick={() => review("approve")} disabled={pending}>
        Approve
      </Button>
      <Button variant="secondary" onClick={() => setRejecting(true)} disabled={pending}>
        Not yet
      </Button>
    </div>
  );
}

export function RequestControls({ id, cashout }: { id: string; cashout: boolean }) {
  const [pending, start] = useTransition();
  const resolve = (decision: "fulfill" | "decline") =>
    start(async () => {
      const result = await resolveRequestAction(id, decision);
      if (!result.ok) return void toast.error(result.error);
      toast.success(decision === "fulfill" ? (cashout ? "Marked as paid." : "Marked as handed over.") : "Declined, and the gold was refunded.");
    });
  return (
    <div className="flex gap-2">
      <Button variant="success" onClick={() => resolve("fulfill")} disabled={pending}>
        {cashout ? "Mark paid" : "Handed over"}
      </Button>
      <Button variant="ghost" onClick={() => resolve("decline")} disabled={pending}>
        Decline
      </Button>
    </div>
  );
}
