/**
 * The Pulse chat classes the Ask screen shares, written once so starters,
 * follow-ups, choices and feedback chips look and move alike
 * (pulse-design-system/docs/03-components.md, 06-motion-reference.md).
 */

/** Pulse rises each new part of the thread 12px into place, once. */
export const ENTER = "animate-in fade-in-0 slide-in-from-bottom-3 duration-350 ease-pulse motion-reduce:animate-none";

/** Answer chip (.rx-chip-answer): a hairline pill that lifts 2px on hover and presses in. */
export const CHIP =
  "inline-flex min-h-8 items-center rounded-full border bg-background px-3.5 py-1.5 text-sm text-foreground/70 transition-all duration-300 ease-pulse outline-none hover:-translate-y-0.5 hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15 active:scale-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/** A chosen chip: Pulse shows state with a tint, never a heavier outline. */
export const CHIP_SELECTED = "bg-muted text-foreground";

/** Follow-up suggestion (.rx-suggestion): underlined text in ink/70 with a hairline underline. */
export const SUGGESTION =
  "rounded-sm text-left text-[15px] text-foreground/70 underline decoration-border underline-offset-4 transition-colors duration-300 outline-none hover:text-foreground hover:decoration-foreground/40 focus-visible:ring-4 focus-visible:ring-ring/15";

/** Small uppercase label for chat chrome (Pulse eyebrow), in ink/60. */
export const EYEBROW = "text-[11px] font-medium tracking-[0.08em] text-foreground/60 uppercase";

/** The record's violet small caps, for anything that shows a project's record (the project page's eyebrow). */
export const RECORD_EYEBROW = "text-[11px] font-bold tracking-[0.16em] text-pulse-accent uppercase";

/** The record's callout: a 3px violet edge on the callout fill (the project page's completeness and client-safe boxes). */
export const RECORD_CALLOUT = "border-l-[3px] border-(--pulse-border-accent) bg-pulse-fill";

/**
 * What the guided tour is about to press: an ink ring, so watchers see where the "click" lands.
 * A ring only, so it works on ink buttons too; quiet text controls add text-foreground themselves.
 */
export const TOUR_TARGET = "ring-2 ring-foreground/50 ring-offset-2 ring-offset-background";

/** Everything attached under an assistant turn sits 44px in: 32px avatar plus the 12px gap. */
export const INDENT = "pl-11";
