"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Smooth, unless someone asked for less motion. */
export const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion() ? "auto" : "smooth");

/** The DOM id of a turn, so the thread can bring a new question into view. */
export const turnElementId = (key: string) => `turn-${key}`;

/** Ways a person moves the page themselves; any of them hands scrolling back to them. */
const READER_EVENTS = ["wheel", "touchmove", "keydown"] as const;
const SCROLL_KEYS = new Set(["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"]);

/**
 * How the thread moves. A new question is brought to the top of the view,
 * and brought there again when its answer lands, so the answer reads from
 * its start, unless the person scrolled in between: someone reading is never
 * pulled away (AI-native research §4.5). When the end is out of view,
 * `atBottom` is false so a "Jump to latest" button can appear.
 */
export function useThreadScroll(
  latest: { key: string; settled: boolean } | undefined,
  { composerInset }: { composerInset: number },
) {
  /** Right after the last answer: while it shows above the composer, the reader has seen the end. */
  const tailRef = useRef<HTMLDivElement>(null);
  /** The very end of the page, past the composer's spacer: where "Jump to latest" goes. */
  const endRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const anchored = useRef(false);

  useEffect(() => {
    const tail = tailRef.current;
    if (!tail) return;
    // The floating composer covers the bottom of the view, so the tail must clear it to count as seen.
    const observer = new IntersectionObserver(([entry]) => setAtBottom(entry?.isIntersecting ?? true), {
      rootMargin: `0px 0px -${composerInset}px 0px`,
    });
    observer.observe(tail);
    return () => observer.disconnect();
  }, [composerInset, latest?.key]);

  useEffect(() => {
    const release = (event: Event) => {
      // Typing the next question isn't scrolling; only keys that move the page are.
      if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) return;
      anchored.current = false;
    };
    for (const event of READER_EVENTS) window.addEventListener(event, release, { passive: true });
    return () => {
      for (const event of READER_EVENTS) window.removeEventListener(event, release);
    };
  }, []);

  const key = latest?.key;
  const settled = latest?.settled ?? false;
  useEffect(() => {
    if (!key) return;
    // A new question takes the anchor; its answer landing scrolls once more only if nobody has moved since.
    if (!settled) anchored.current = true;
    else if (!anchored.current) return;
    document.getElementById(turnElementId(key))?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    if (settled) anchored.current = false;
  }, [key, settled]);

  const jump = useCallback(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: scrollBehavior() });
  }, []);

  return { tailRef, endRef, atBottom, jump };
}
