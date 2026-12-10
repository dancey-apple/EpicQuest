"use client";

import { useState } from "react";
import { cx } from "./ui";

/**
 * A big-button PIN pad that's easy for small fingers. Writes the digits to a
 * hidden input so it works inside any form.
 */
export function PinPad({ name = "pin", length = 4, maxLength = 6 }: { name?: string; length?: number; maxLength?: number }) {
  const [pin, setPin] = useState("");

  const press = (digit: string) => {
    if (pin.length >= maxLength) return;
    setPin(pin + digit);
  };

  const dots = Math.max(length, pin.length);
  return (
    <div className="flex flex-col items-center gap-4">
      <input type="hidden" name={name} value={pin} />
      <div className="flex gap-3" aria-live="polite" aria-label={`${pin.length} digits entered`}>
        {Array.from({ length: dots }, (_, i) => (
          <span
            key={i}
            className={cx(
              "size-4 rounded-full ring-2 ring-arcane-400 transition-colors",
              i < pin.length ? "bg-arcane-400" : "bg-transparent",
            )}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <PadButton key={d} onClick={() => press(d)}>
            {d}
          </PadButton>
        ))}
        <PadButton onClick={() => setPin("")} label="Clear">
          ✕
        </PadButton>
        <PadButton onClick={() => press("0")}>0</PadButton>
        <PadButton onClick={() => setPin(pin.slice(0, -1))} label="Delete last digit">
          ⌫
        </PadButton>
      </div>
    </div>
  );
}

function PadButton({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-16 place-items-center rounded-2xl bg-ink-800 text-2xl font-extrabold text-ink-50 ring-1 ring-ink-600 transition active:scale-95 active:bg-ink-700"
    >
      {children}
    </button>
  );
}
