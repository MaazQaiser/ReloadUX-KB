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

/**
 * The chat's type scale (docs/research/chat-typography-2026.md): six sizes and two weights, so every
 * answer reads in one order: the project's name, the answer, its facts and results, then captions.
 * Tailwind's rem sizes, so browser zoom scales all of it. Text tones: ink for titles, values and bold;
 * ink/90 for reading text; ink/70 for labels and captions; ink/60 for hints. The project page keeps
 * Pulse's larger document scale.
 */
export const TYPE = {
  /** The one project an answer is about: serif 24/1.2. */
  title: "font-heading text-2xl leading-[1.2] font-bold tracking-[-0.02em]",
  /** Project names on cards: serif 20/1.25. */
  subtitle: "font-heading text-xl leading-[1.25] font-bold tracking-[-0.02em]",
  /** Results numbers: serif 20, tabular, kept below the title so the name leads. */
  stat: "font-heading text-xl leading-none font-bold tracking-[-0.02em] tabular-nums",
  /** Reading text: the answer, summaries, stories, callouts: 16/1.625. */
  body: "text-base leading-relaxed",
  /** Labels, fact rows, card text, chips, follow-ups, status lines: 14/22. */
  small: "text-sm leading-[1.375rem]",
  /** Meta under screens, badges, hints: 12/16. */
  caption: "text-xs",
} as const;

/** The NDA mark: a hairline pill in small caps, at the scale's 11px floor. */
export const NDA_PILL = "rounded-full border px-2 py-0.5 text-[11px] leading-4 font-medium tracking-[0.08em] text-foreground/70 uppercase";

/** Follow-up suggestion (.rx-suggestion): underlined text in ink/70 with a hairline underline. */
export const SUGGESTION =
  "rounded-sm text-left text-sm text-foreground/70 underline decoration-border underline-offset-4 transition-colors duration-300 outline-none hover:text-foreground hover:decoration-foreground/40 focus-visible:ring-4 focus-visible:ring-ring/15";

/** Small uppercase label for chat chrome (Pulse eyebrow), in ink/60. */
export const EYEBROW = "text-[11px] leading-4 font-medium tracking-[0.08em] text-foreground/60 uppercase";

/** The record's violet small caps, for anything that shows a project's record (the project page's eyebrow). */
export const RECORD_EYEBROW = "text-[11px] leading-4 font-bold tracking-[0.16em] text-pulse-accent uppercase";

/** The record's callout: a 3px violet edge on the callout fill (the project page's completeness and client-safe boxes). */
export const RECORD_CALLOUT = "border-l-[3px] border-(--pulse-border-accent) bg-pulse-fill";

/**
 * What the guided tour is about to press: an ink ring, so watchers see where the "click" lands.
 * A ring only, so it works on ink buttons too; quiet text controls add text-foreground themselves.
 */
export const TOUR_TARGET = "ring-2 ring-foreground/50 ring-offset-2 ring-offset-background";

/** Everything attached under an assistant turn sits 44px in: 32px avatar plus the 12px gap. */
export const INDENT = "pl-11";
