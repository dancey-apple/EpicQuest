"use client";

import { useEffect, useState } from "react";
import { cx } from "./ui";
import { Glyph } from "./glyph";

/** Picks a voice in the page's language, preferring ones that sound natural. */
function pickVoice(): SpeechSynthesisVoice | undefined {
  const lang = document.documentElement.lang || "en";
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  return voices.find((v) => /natural|enhanced|premium|google/i.test(v.name)) ?? voices.find((v) => v.default) ?? voices[0];
}

/**
 * Reads text out loud with the device's built-in voice, for players who
 * can't read yet. Renders nothing on devices without speech.
 */
export function SpeakButton({ text, className, size = "md" }: { text: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    // Only known in the browser, so it has to be read after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported("speechSynthesis" in window);
  }, []);

  if (!supported) return null;

  const speak = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = pickVoice() ?? null;
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    utterance.onend = utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={speak}
      aria-label={`Read out loud: ${text}`}
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-ink-900 text-arcane-100 shadow-lg ring-2 ring-arcane-400/70 transition hover:bg-arcane-700 active:scale-95",
        size === "lg" ? "size-12 text-2xl" : size === "sm" ? "size-7 text-sm" : "size-9 text-lg",
        speaking && "animate-pulse ring-2 ring-arcane-300",
        className,
      )}
    >
      <span aria-hidden><Glyph icon="🔊" /></span>
    </button>
  );
}

/** Says a short phrase without a button, e.g. a cheer after finishing. */
export function sayOutLoud(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = pickVoice() ?? null;
  utterance.rate = 0.95;
  utterance.pitch = 1.15;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
