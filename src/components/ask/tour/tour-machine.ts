import type { Turn, TurnErrorCode } from "../ask-events";
import type { TourScript, TourStep } from "./script";

/**
 * The guided tour as a pure state machine, so every state can be tested and
 * drawn on the chat states page. The hook (use-tour.ts) owns the timers and
 * calls into the chat; this file only decides what comes next.
 */

/** Where the current step is. */
export type TourPhase = "intro" | "typing" | "clicking" | "answering" | "reading" | "recovering" | "finished";

/** Why the tour is waiting instead of moving on. Stopped and blocked ask the step's question again on resume. */
export type TourHold =
  | { reason: "paused" }
  | { reason: "panel" }
  | { reason: "hidden" }
  | { reason: "takeover" }
  | { reason: "stopped" }
  | { reason: "blocked"; code: TurnErrorCode; retryAt?: number };

export interface TourState {
  script: TourScript;
  step: number;
  phase: TourPhase;
  /** How much of the question is in the composer while typing. */
  typed: number;
  hold: TourHold | null;
  /** The turn this step asked, and when that attempt began, so an older settled turn is never mistaken for it. */
  turnKey?: string;
  since?: number;
  /** The step's rehearsed failure has been shown; a failure after that is real. */
  rehearsed: boolean;
}

export type TourEvent =
  | { type: "intro_done" }
  | { type: "typed"; count: number }
  /** The click target isn't offered (the records changed), so the question is typed instead. */
  | { type: "type_instead" }
  | { type: "sent"; turnKey: string; since: number }
  | { type: "settled"; turn: Pick<Turn, "state" | "error"> }
  | { type: "read_done" }
  | { type: "retried"; since: number }
  | { type: "hold"; hold: TourHold }
  /** Resumes. With a reason, only that hold is lifted (a closed panel doesn't undo Pause). */
  | { type: "release"; reason?: TourHold["reason"] };

export const INTRO_MS = 4_000;
/** The beat between the last character and Send pressing in. */
export const SEND_BEAT_MS = 450;
/** How long a chip or follow-up is highlighted before the tour presses it. */
export const CLICK_MS = 900;
/** How long a rehearsed error stays up before the tour presses Try again. */
export const RECOVER_MS = 2_500;
const READ_BASE_MS = 4_000;
const READ_PER_BLOCK_MS = 1_000;
const READ_PER_CARD_MS = 500;
const READ_PER_WORD_MS = 60;
const READ_MAX_MS = 10_000;

const HOLD_RANK: Record<TourHold["reason"], number> = { panel: 1, hidden: 1, paused: 2, takeover: 2, stopped: 3, blocked: 3 };

export function currentStep(state: TourState): TourStep | undefined {
  return state.script.steps[state.step];
}

function startPhase(step: TourStep | undefined): TourPhase {
  if (!step) return "finished";
  return step.action.kind === "click" ? "clicking" : "typing";
}

export function startTour(script: TourScript): TourState {
  return { script, step: 0, phase: "intro", typed: 0, hold: null, rehearsed: false };
}

function nextStep(state: TourState): TourState {
  const step = state.step + 1;
  return { ...state, step, phase: startPhase(state.script.steps[step]), typed: 0, hold: null, turnKey: undefined, since: undefined, rehearsed: false };
}

function settle(state: TourState, turn: Pick<Turn, "state" | "error">): TourState {
  if (turn.state === "done") return { ...state, phase: "reading" };
  if (turn.state === "stopped") return { ...state, hold: { reason: "stopped" } };
  if (turn.state !== "error" || !turn.error) return state;
  const step = currentStep(state);
  const rehearsal = step?.action.kind === "type" && step.action.simulate === "network" && !state.rehearsed;
  if (rehearsal && turn.error.code === "network") return { ...state, phase: "recovering", rehearsed: true };
  return { ...state, hold: { reason: "blocked", code: turn.error.code, ...(turn.error.retryAt && { retryAt: turn.error.retryAt }) } };
}

export function tourReducer(state: TourState, event: TourEvent): TourState {
  switch (event.type) {
    case "intro_done":
      return state.phase === "intro" ? { ...state, phase: startPhase(currentStep(state)) } : state;
    case "typed":
      return state.phase === "typing" ? { ...state, typed: event.count } : state;
    case "type_instead":
      return state.phase === "clicking" ? { ...state, phase: "typing", typed: 0 } : state;
    case "sent":
      return { ...state, phase: "answering", turnKey: event.turnKey, since: event.since };
    case "settled":
      return state.phase === "answering" ? settle(state, event.turn) : state;
    case "read_done":
      return state.phase === "finished" ? state : nextStep(state);
    case "retried":
      return { ...state, phase: "answering", hold: null, since: event.since };
    case "hold":
      // A turn's own problem outranks a pause the reader asked for, which outranks an automatic one,
      // so closing a panel never undoes Pause.
      if (state.phase === "finished" || (state.hold && HOLD_RANK[state.hold.reason] > HOLD_RANK[event.hold.reason])) return state;
      return { ...state, hold: event.hold };
    case "release":
      if (!state.hold || (event.reason && state.hold.reason !== event.reason)) return state;
      return { ...state, hold: null };
  }
}

/** Resuming from these asks the step's question again rather than just carrying on. */
export function resumeAsksAgain(hold: TourHold | null): boolean {
  return hold?.reason === "stopped" || hold?.reason === "blocked";
}

/** The question a step puts in the composer. */
export function stepQuestion(step: TourStep): string {
  return step.action.question;
}

/**
 * Milliseconds before character `index` appears: a quick, uneven typist
 * (35–55 ms a key, a little longer after a space, a pause after punctuation).
 * Deterministic, so the tour and its tests play the same way.
 */
export function typingDelay(text: string, index: number): number {
  const previous = text[index - 1] ?? "";
  const jitter = (text.charCodeAt(index) * 37 + index * 17) % 21;
  if (/[,.?!:]/.test(previous)) return 160 + jitter;
  if (previous === " ") return 55 + jitter;
  return 35 + jitter;
}

/** How long an answer stays up before the next question: longer for more to read (the brief, blocks, cards), never more than 10 s. */
export function readTimeMs(turn: Pick<Turn, "blocks" | "projects" | "text">): number {
  const blocks = turn.blocks.filter((block) => block.kind !== "follow_ups" && block.kind !== "choices").length;
  const cards = Math.min(turn.projects.length, 4);
  const words = turn.text.split(/\s+/).filter(Boolean).length;
  return Math.min(READ_MAX_MS, READ_BASE_MS + blocks * READ_PER_BLOCK_MS + cards * READ_PER_CARD_MS + words * READ_PER_WORD_MS);
}

/** The bar's line while the tour waits, in plain words. The rate-limit countdown is added by the bar. */
export function holdMessage(hold: TourHold): string {
  switch (hold.reason) {
    case "paused":
      return "Paused.";
    case "panel":
      return "Paused while the project is open.";
    case "hidden":
      return "Paused while this tab is in the background.";
    case "takeover":
      return "You're typing, so the tour is paused.";
    case "stopped":
      return "You stopped the answer. Resume asks it again.";
    case "blocked":
      if (hold.code === "rate_limited") return "Waiting out the question limit, then it carries on.";
      if (hold.code === "offline") return "You're offline. The tour carries on when you're back.";
      return "This answer didn't arrive. Resume asks again, or skip this step.";
  }
}

/** One short line for screen readers each time the tour moves or waits. */
export function tourAnnouncement(state: TourState): string {
  const total = state.script.steps.length;
  if (state.phase === "finished") return `${state.script.title} finished.`;
  if (state.hold) return holdMessage(state.hold);
  if (state.phase === "intro") return `${state.script.title}. ${state.script.intro}`;
  const step = currentStep(state);
  return step ? `Step ${state.step + 1} of ${total}: ${step.caption}` : "";
}
