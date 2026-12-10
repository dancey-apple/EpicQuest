"use client";

import confetti from "canvas-confetti";

const COLORS = ["#a855f7", "#c88bff", "#ff5fa2", "#fbbf24", "#38bdf8"];

/** A burst of confetti. Skipped for people who prefer reduced motion. */
export function celebrate(size: "small" | "big" = "small"): void {
  const big = size === "big";
  void confetti({
    particleCount: big ? 180 : 70,
    spread: big ? 110 : 70,
    startVelocity: big ? 45 : 35,
    origin: { y: 0.75 },
    colors: COLORS,
    disableForReducedMotion: true,
  });
  if (big) {
    setTimeout(() => {
      void confetti({ particleCount: 90, angle: 60, spread: 70, origin: { x: 0, y: 0.8 }, colors: COLORS, disableForReducedMotion: true });
      void confetti({ particleCount: 90, angle: 120, spread: 70, origin: { x: 1, y: 0.8 }, colors: COLORS, disableForReducedMotion: true });
    }, 250);
  }
}
