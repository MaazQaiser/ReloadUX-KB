"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { OUTLINE_MIN_TURNS, outlineEntries, rowHeight, type OutlineTurn } from "@/lib/outline";
import { cn } from "@/lib/utils";
import { EYEBROW } from "./pulse-classes";
import { useActiveTurn } from "./use-active-turn";
import { scrollBehavior, turnElementId } from "./use-thread-scroll";

const MOVE_KEYS = new Set(["ArrowUp", "ArrowDown", "Home", "End"]);

/**
 * The conversation outline for a long chat: one short line per question on
 * the screen's right edge. The line being read is ink; hovering or focusing
 * one previews that exchange, and clicking goes straight to it. One tab stop,
 * arrows to move, Enter to jump. Desktop only: phones keep "Jump to latest".
 */
export function ConversationOutline({ turns }: { turns: readonly OutlineTurn[] }) {
  const entries = outlineEntries(turns);
  const active = useActiveTurn(entries.map((entry) => entry.key));
  const [previewed, setPreviewed] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  if (entries.length < OUTLINE_MIN_TURNS) return null;

  const activeIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.key === active),
  );
  // The one tab stop: where the keyboard last was, else the line being read.
  const tabStop = focused ?? activeIndex;
  const count = entries.length;

  function jump(index: number) {
    const entry = entries[index];
    const turn = entry && document.getElementById(turnElementId(entry.key));
    if (!turn) return;
    turn.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    // Focus follows, so a keyboard or screen-reader user lands on the question too.
    turn.focus({ preventScroll: true });
    setPreviewed(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!MOVE_KEYS.has(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home" ? 0 : event.key === "End" ? count - 1 : Math.min(count - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)));
    buttons.current[next]?.focus();
  }

  return (
    <nav
      aria-label="Conversation outline"
      className="fixed top-1/2 right-3 z-30 hidden -translate-y-1/2 lg:block"
      onPointerLeave={() => setPreviewed(null)}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setPreviewed(null);
        setFocused(null);
      }}
    >
      <ol className="flex flex-col">
        {entries.map((entry, index) => {
          const current = index === activeIndex;
          const lit = current || index === previewed;
          return (
            <li key={entry.key} className="relative" style={{ height: rowHeight(count) }} onPointerEnter={() => setPreviewed(index)}>
              <button
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                type="button"
                tabIndex={index === tabStop ? 0 : -1}
                aria-current={current ? "true" : undefined}
                aria-label={`Question ${index + 1} of ${count}: ${entry.question}`}
                onClick={() => jump(index)}
                onFocus={() => {
                  setFocused(index);
                  setPreviewed(index);
                }}
                onKeyDown={(event) => onKeyDown(event, index)}
                // The whole row is the target, so a thin line is still easy to hit.
                className="flex h-full w-7 items-center justify-end rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block h-0.5 rounded-full transition-[width,background-color] duration-200 ease-pulse motion-reduce:transition-none",
                    lit ? "bg-foreground" : "bg-foreground/25",
                    index === previewed ? "w-6" : current ? "w-5" : "w-3",
                  )}
                />
              </button>
              {index === previewed && (
                // Pulse's glass chrome, like the composer and "Jump to latest"; the button's label already says the question.
                <div
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-full mr-3 w-72 -translate-y-1/2 rounded-2xl border bg-background/90 px-4 py-3 shadow-pulse-soft-lg backdrop-blur-xl animate-in fade-in-0 slide-in-from-right-1 duration-200 motion-reduce:animate-none"
                >
                  <p className={EYEBROW}>
                    Question {index + 1} of {count}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-foreground">{entry.question}</p>
                  <p className="mt-1 truncate text-[13px] text-foreground/60">{entry.summary}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
