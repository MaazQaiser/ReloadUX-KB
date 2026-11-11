"use client";

import { useEffect, useState } from "react";
import { turnElementId } from "./use-thread-scroll";

/** Where reading happens: a question counts as "on screen" once its top passes this share of the view. */
const READING_LINE = 0.4;

/**
 * The turn being read, for the outline's "you are here": the last one whose
 * top has passed the reading line, or the newest once the page is at its end
 * (a short last answer may never reach the line). Measured on scroll, at most
 * once a frame; a long chat is a few dozen elements, so this stays cheap.
 */
export function useActiveTurn(keys: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(undefined);
  const signature = keys.join("|");

  useEffect(() => {
    const list = signature ? signature.split("|") : [];
    if (list.length === 0) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = list[0];
      for (const key of list) {
        const top = document.getElementById(turnElementId(key))?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = key;
      }
      setActive(atEnd ? list.at(-1) : current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [signature]);

  return active;
}
