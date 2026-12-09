"use client";

import { useEffect, useRef, useState } from "react";

/** About 30 words a second, but never longer than this for the whole answer. */
const MS_PER_WORD = 33;
const MAX_REVEAL_MS = 2000;

/** The words of a text, each with the space after it, so joining them gives the text back. */
export function splitWords(text: string): string[] {
  return text.match(/\s*\S+\s*/g) ?? [];
}

/**
 * The first `count` words, with a dangling "**" closed so a half-shown bold
 * phrase renders bold instead of showing its asterisks.
 */
export function revealedPrefix(words: readonly string[], count: number): string {
  const shown = words.slice(0, count).join("").trimEnd();
  return (shown.match(/\*\*/g) ?? []).length % 2 === 1 ? `${shown}**` : shown;
}

/** How many words should be showing `elapsedMs` into the reveal. */
export function wordsAt(total: number, elapsedMs: number): number {
  const msPerWord = Math.min(MS_PER_WORD, MAX_REVEAL_MS / Math.max(total, 1));
  return Math.min(total, Math.floor(elapsedMs / msPerWord) + 1);
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Shows an answer word by word as it arrives, the way a streamed reply reads.
 * The agent's text comes in one burst once the fact guard has passed it, so
 * the pacing happens here. Answers opened from a saved chat, and readers who
 * ask for reduced motion, get the whole text at once.
 */
export function useRevealedText(text: string, animate: boolean): { shown: string; revealing: boolean } {
  const words = splitWords(text);
  const total = words.length;
  const [count, setCount] = useState(animate ? 0 : total);
  const startedAt = useRef<number | null>(null);
  const enabled = animate && !prefersReducedMotion();

  useEffect(() => {
    if (!enabled || total === 0) return;
    let frame = 0;
    // The clock starts with the first word and carries on if more text arrives.
    const tick = (now: number) => {
      startedAt.current ??= now;
      const next = wordsAt(total, now - startedAt.current);
      setCount(next);
      if (next < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, total]);

  if (!enabled) return { shown: text, revealing: false };
  return { shown: revealedPrefix(words, count), revealing: count < total };
}
