"use client";

import { useCallback, useEffect, useReducer, useSyncExternalStore } from "react";
import { latestSuggestions, type Turn } from "../ask-events";
import type { AskOptions } from "../use-ask";
import type { TourAction, TourScript } from "./script";
import {
  CLICK_MS,
  currentStep,
  INTRO_MS,
  readTimeMs,
  RECOVER_MS,
  resumeAsksAgain,
  SEND_BEAT_MS,
  startTour,
  tourReducer,
  typingDelay,
  type TourEvent,
  type TourHold,
  type TourState,
} from "./tour-machine";

type Action = { type: "start"; script: TourScript } | { type: "exit" } | TourEvent;

function reducer(state: TourState | null, action: Action): TourState | null {
  if (action.type === "start") return startTour(action.script);
  if (action.type === "exit") return null;
  return state && tourReducer(state, action);
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
/** With Reduce Motion on, each question appears at once instead of being typed. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
}

/** Whether the last answer offers what a click step would press. */
function isOffered(action: Extract<TourAction, { kind: "click" }>, turns: readonly Turn[]): boolean {
  const { followUps, choices } = latestSuggestions(turns);
  return action.from === "choices" ? choices.some((choice) => choice.question === action.question) : followUps.includes(action.question);
}

interface Chat {
  turns: readonly Turn[];
  ask: (question: string, options: AskOptions) => string;
  retry: (key: string) => void;
  reset: () => void;
  setQuestion: (value: string) => void;
}

/**
 * Plays a guided tour on the Ask screen: types each question into the
 * composer, sends it, waits for the real answer and long enough to read it,
 * then moves on. Every wait is a timer started here and cleared when the
 * tour is held, so pausing anywhere is safe.
 */
export function useTour({ turns, ask, retry, reset, setQuestion }: Chat) {
  const [tour, dispatch] = useReducer(reducer, null);
  const reducedMotion = useReducedMotion();
  const phase = tour?.phase;
  const held = Boolean(tour?.hold);
  const step = tour ? currentStep(tour) : undefined;
  const action = step?.action;
  const typed = tour?.typed ?? 0;
  // Only this attempt counts: an older settled turn (or the failed try before a retry) is never it.
  const turn = tour?.turnKey ? turns.find((candidate) => candidate.key === tour.turnKey && candidate.startedAt >= (tour.since ?? 0)) : undefined;
  const offered = action?.kind === "click" && isOffered(action, turns);
  const readMs = turn ? readTimeMs(turn) : 0;

  const send = useCallback(
    (question: string, simulate?: AskOptions["simulate"]) => {
      setQuestion("");
      const since = Date.now();
      dispatch({ type: "sent", turnKey: ask(question, { tour: true, simulate }), since });
    },
    [ask, setQuestion],
  );

  const askAgain = useCallback(
    (turnKey: string) => {
      dispatch({ type: "retried", since: Date.now() });
      retry(turnKey);
    },
    [retry],
  );

  // The intro stays up long enough to read the situation.
  useEffect(() => {
    if (phase !== "intro" || held) return;
    const timer = setTimeout(() => dispatch({ type: "intro_done" }), INTRO_MS);
    return () => clearTimeout(timer);
  }, [phase, held]);

  // Typing: one character at a time, then a beat, then Send.
  useEffect(() => {
    if (phase !== "typing" || held || !action) return;
    const { question } = action;
    const simulate = action.kind === "type" ? action.simulate : undefined;
    if (typed >= question.length) {
      const timer = setTimeout(() => send(question, simulate), SEND_BEAT_MS);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(
      () => {
        const count = reducedMotion ? question.length : typed + 1;
        setQuestion(question.slice(0, count));
        dispatch({ type: "typed", count });
      },
      reducedMotion ? 0 : typingDelay(question, typed),
    );
    return () => clearTimeout(timer);
  }, [phase, held, action, typed, reducedMotion, send, setQuestion]);

  // Clicking: the chip or follow-up is highlighted, then pressed; typed instead if it isn't there.
  useEffect(() => {
    if (phase !== "clicking" || held || action?.kind !== "click") return;
    const timer = offered ? setTimeout(() => send(action.question), CLICK_MS) : setTimeout(() => dispatch({ type: "type_instead" }), 0);
    return () => clearTimeout(timer);
  }, [phase, held, action, offered, send]);

  // Answering: move on once this step's turn settles, however it ends.
  useEffect(() => {
    if (phase !== "answering" || !turn || turn.state === "streaming") return;
    const settled = { state: turn.state, error: turn.error };
    const timer = setTimeout(() => dispatch({ type: "settled", turn: settled }), 0);
    return () => clearTimeout(timer);
  }, [phase, turn]);

  // Reading, then the next step.
  useEffect(() => {
    if (phase !== "reading" || held) return;
    const timer = setTimeout(() => dispatch({ type: "read_done" }), readMs);
    return () => clearTimeout(timer);
  }, [phase, held, readMs, step]);

  // The rehearsed failure stays up a moment, then Try again is pressed.
  const turnKey = tour?.turnKey;
  useEffect(() => {
    if (phase !== "recovering" || held || !turnKey) return;
    const timer = setTimeout(() => askAgain(turnKey), RECOVER_MS);
    return () => clearTimeout(timer);
  }, [phase, held, turnKey, askAgain]);

  // A real rate limit: carry on by itself once asking is allowed again.
  const hold = tour?.hold;
  const retryAt = hold?.reason === "blocked" ? hold.retryAt : undefined;
  useEffect(() => {
    if (!retryAt || !turnKey) return;
    const timer = setTimeout(() => askAgain(turnKey), Math.max(0, retryAt - Date.now()) + 300);
    return () => clearTimeout(timer);
  }, [retryAt, turnKey, askAgain]);

  // Offline: carry on when the connection is back.
  const waitingForNetwork = hold?.reason === "blocked" && hold.code === "offline";
  useEffect(() => {
    if (!waitingForNetwork || !turnKey) return;
    const onOnline = () => askAgain(turnKey);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [waitingForNetwork, turnKey, askAgain]);

  // A tab in the background: nobody is watching, so nothing moves on.
  const active = tour !== null && phase !== "finished";
  useEffect(() => {
    if (!active) return;
    const onVisibility = () =>
      dispatch(document.visibilityState === "hidden" ? { type: "hold", hold: { reason: "hidden" } } : { type: "release", reason: "hidden" });
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [active]);

  const start = useCallback(
    (script: TourScript) => {
      reset();
      setQuestion("");
      dispatch({ type: "start", script });
    },
    [reset, setQuestion],
  );

  const resume = useCallback(() => {
    if (resumeAsksAgain(hold ?? null) && turnKey) askAgain(turnKey);
    else dispatch({ type: "release" });
  }, [hold, turnKey, askAgain]);

  /** Moves on now: skips the wait, finishes typing, presses the target, or skips a step that failed. */
  const next = useCallback(() => {
    if (!tour || !action) return;
    if (resumeAsksAgain(tour.hold)) {
      dispatch({ type: "read_done" });
      return;
    }
    dispatch({ type: "release" });
    if (phase === "intro") dispatch({ type: "intro_done" });
    else if (phase === "typing") {
      setQuestion(action.question);
      dispatch({ type: "typed", count: action.question.length });
    } else if (phase === "clicking") {
      if (offered) send(action.question);
      else dispatch({ type: "type_instead" });
    } else if (phase === "reading") dispatch({ type: "read_done" });
    else if (phase === "recovering" && turnKey) askAgain(turnKey);
  }, [tour, action, phase, offered, turnKey, send, setQuestion, askAgain]);

  const exit = useCallback(() => {
    // Someone who took over keeps what they typed; the tour's half-typed question goes.
    if (hold?.reason !== "takeover") setQuestion("");
    dispatch({ type: "exit" });
  }, [hold, setQuestion]);

  const holdFor = useCallback((reason: Extract<TourHold["reason"], "paused" | "panel" | "takeover">) => dispatch({ type: "hold", hold: { reason } }), []);
  const releaseFor = useCallback((reason: TourHold["reason"]) => dispatch({ type: "release", reason }), []);
  const pause = useCallback(() => holdFor("paused"), [holdFor]);

  // What the tour is about to press, so it can be ringed first.
  const highlight = held ? undefined : phase === "clicking" && offered ? action?.question : phase === "recovering" ? "retry" : undefined;
  // Who is typing in the composer, while the tour types or is about to send.
  const typist = active && phase === "typing" && !held ? tour.script.persona.name.split(" ")[0] : undefined;

  return {
    tour,
    /** The tour is playing or waiting, not finished. */
    active,
    highlight,
    typist,
    readMs,
    canSkip: Boolean(tour && (phase !== "answering" || resumeAsksAgain(tour.hold))),
    start,
    pause,
    resume,
    next,
    exit,
    holdFor,
    releaseFor,
  };
}
