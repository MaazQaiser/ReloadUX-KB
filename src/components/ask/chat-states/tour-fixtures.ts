import { SEHAR_JOURNEY } from "../tour/script";
import { resumeAsksAgain, startTour, type TourHold, type TourPhase, type TourState } from "../tour/tour-machine";

/**
 * Every state of the guided tour's bar, as data, for the chat states page:
 * the real bar and composer render each one, so nobody has to wait for a
 * rate limit or a dropped connection to review them.
 */

export interface TourExample {
  id: string;
  title: string;
  /** What to look for, for the reviewer. */
  note: string;
  tour: TourState;
  canSkip: boolean;
  /** How long the current answer is given, for the reading fill. */
  readMs: number;
  composer: {
    value: string;
    typist?: string;
    busy?: boolean;
    choices?: { label: string; question: string }[];
    highlight?: string;
  };
}

const question = (step: number) => SEHAR_JOURNEY.steps[step]?.action.question ?? "";
const REHEARSAL = SEHAR_JOURNEY.steps.findIndex((step) => step.action.kind === "type" && step.action.simulate);
const CHOICES = ["Shiftready", "Fluentry", "Admitly", "Learnloop"].map((name) => ({ label: name, question: `Tell me everything about ${name}` }));

function example(
  id: string,
  title: string,
  note: string,
  state: { step: number; phase: TourPhase; hold?: TourHold; typed?: number },
  composer: TourExample["composer"] = { value: "" },
): TourExample {
  const tour: TourState = { ...startTour(SEHAR_JOURNEY), ...state, hold: state.hold ?? null, rehearsed: state.phase === "recovering" };
  return { id, title, note, tour, composer, readMs: 7_000, canSkip: tour.phase !== "answering" || resumeAsksAgain(tour.hold) };
}

export function tourExamples(now: number): TourExample[] {
  const typed = 24;
  return [
    example("tour-intro", "Intro", "Who is asking and why, for 4 seconds while the step fills; Next skips it.", { step: 0, phase: "intro" }),
    example(
      "tour-typing",
      "Typing",
      "The question types itself in as Sehar, a key at a time. With Reduce Motion on it appears at once.",
      { step: 0, phase: "typing", typed },
      { value: question(0).slice(0, typed), typist: "Sehar" },
    ),
    example("tour-answering", "Answering", "The answer's own waiting states show in the thread; Next is off until it lands.", { step: 0, phase: "answering" }, { value: "", busy: true }),
    example("tour-reading", "Reading", "The step fills while there's time to read: 4 s, plus a second a block, never more than 10 s.", { step: 0, phase: "reading" }),
    example(
      "tour-clicking",
      "Pressing a choice",
      "What the tour is about to press gets an ink ring first; follow-ups are scrolled into view.",
      { step: 2, phase: "clicking" },
      { value: "", choices: CHOICES, highlight: "Tell me everything about Admitly" },
    ),
    example("tour-recovering", "Rehearsed failure", "Simulated, and the caption says so. Try again is ringed, then pressed after 2.5 s.", { step: REHEARSAL, phase: "recovering" }),
    example("tour-paused", "Paused", "Pause or Esc. Nothing moves on until Resume.", { step: 3, phase: "reading", hold: { reason: "paused" } }),
    example("tour-panel", "Project open", "Opening a project pauses the tour; closing it carries on.", { step: 3, phase: "reading", hold: { reason: "panel" } }),
    example("tour-hidden", "In the background", "Nobody is watching, so nothing moves on until the tab is back.", { step: 3, phase: "reading", hold: { reason: "hidden" } }),
    example(
      "tour-takeover",
      "Taken over",
      "Typing pauses the tour and keeps your words; sending your own question ends it.",
      { step: 3, phase: "typing", typed: 9, hold: { reason: "takeover" } },
      { value: "What did we build for Ledgerly" },
    ),
    example("tour-rate", "Question limit", "A real 429: it counts down and carries on by itself.", {
      step: 5,
      phase: "answering",
      hold: { reason: "blocked", code: "rate_limited", retryAt: now + 18_000 },
    }),
    example("tour-offline", "Offline", "It carries on by itself when the connection is back.", { step: 5, phase: "answering", hold: { reason: "blocked", code: "offline" } }),
    example("tour-failed", "Answer didn't arrive", "Resume asks again; Next becomes Skip this step.", { step: 5, phase: "answering", hold: { reason: "blocked", code: "server" } }),
    example("tour-stopped", "Stopped", "Stop or Esc while an answer is on its way; Resume asks it again.", { step: 6, phase: "answering", hold: { reason: "stopped" } }),
  ];
}
