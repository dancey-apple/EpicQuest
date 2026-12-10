"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { cancelRequestAction } from "@/app/(game)/actions";
import { Button } from "./ui";

export function CancelRequestButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await cancelRequestAction(id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
        })
      }
    >
      Cancel
    </Button>
  );
}
