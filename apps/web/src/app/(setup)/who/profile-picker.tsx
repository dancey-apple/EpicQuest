"use client";

import { useState } from "react";
import { ActionForm, FormError, Input, SubmitButton } from "@/components/forms";
import { PinPad } from "@/components/pin-pad";
import { Avatar, Button, cx } from "@/components/ui";
import { switchProfileAction } from "../actions";

export interface ProfileOption {
  id: string;
  displayName: string;
  avatar: string;
  color: string;
  isGrownUp: boolean;
  current: boolean;
  /** What it takes to switch to this profile from the current one. */
  needs: "none" | "pin" | "password";
}

export function ProfilePicker({ profiles }: { profiles: ProfileOption[] }) {
  const [chosen, setChosen] = useState<ProfileOption | null>(null);

  return (
    <ActionForm action={switchProfileAction} className="flex w-full flex-col items-center gap-6">
      {chosen && <input type="hidden" name="memberId" value={chosen.id} />}

      {!chosen || chosen.needs === "none" ? (
        <ul className="flex flex-wrap justify-center gap-5">
          {profiles.map((p) => (
            <li key={p.id}>
              <button
                type={p.needs === "none" ? "submit" : "button"}
                name="memberId"
                value={p.id}
                onClick={() => setChosen(p)}
                className={cx(
                  "group flex w-32 flex-col items-center gap-3 rounded-3xl p-4 transition hover:bg-ink-800/70",
                  p.current && "bg-ink-800/60 ring-2 ring-arcane-400/60",
                )}
              >
                <Avatar avatar={p.avatar} color={p.color} size="xl" className="transition group-hover:scale-105 group-active:scale-95" />
                <span className="text-lg font-extrabold">{p.displayName}</span>
                {p.isGrownUp && <span className="-mt-2 text-xs font-bold text-ink-400">Grown-up</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-5">
          <Avatar avatar={chosen.avatar} color={chosen.color} size="xl" />
          <p className="text-xl font-extrabold">
            {chosen.needs === "pin" ? `Hi ${chosen.displayName}! Enter your PIN` : `Grown-up check for ${chosen.displayName}`}
          </p>
          {chosen.needs === "pin" ? (
            <PinPad />
          ) : (
            <div className="w-72">
              <Input name="password" type="password" autoComplete="current-password" autoFocus placeholder="Your password" aria-label="Password" />
            </div>
          )}
          <FormError showFieldErrors />
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setChosen(null)}>
              Back
            </Button>
            <SubmitButton pendingText="Checking…">Go!</SubmitButton>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
