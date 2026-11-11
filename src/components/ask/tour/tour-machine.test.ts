import { describe, expect, it } from "vitest";
import { ERROR_COPY } from "../ask-events";
import { SEHAR_JOURNEY } from "./script";
import {
  readTimeMs,
  resumeAsksAgain,
  startTour,
  tourAnnouncement,
  tourReducer,
  typingDelay,
  type TourEvent,
  type TourState,
} from "./tour-machine";

const play = (state: TourState, ...events: TourEvent[]) => events.reduce(tourReducer, state);
const at = (step: number, phase: TourState["phase"]): TourState => ({ ...startTour(SEHAR_JOURNEY), step, phase });
const networkError = { state: "error" as const, error: { code: "network" as const, message: ERROR_COPY.network } };

describe("tourReducer", () => {
  it("plays a step: intro, typing, answering, reading, then the next step", () => {
    let state = startTour(SEHAR_JOURNEY);
    expect(state.phase).toBe("intro");
    state = play(state, { type: "intro_done" }, { type: "typed", count: 5 });
    expect(state).toMatchObject({ step: 0, phase: "typing", typed: 5 });
    state = play(state, { type: "sent", turnKey: "t1", since: 100 }, { type: "settled", turn: { state: "done" } });
    expect(state).toMatchObject({ phase: "reading", turnKey: "t1", since: 100 });
    state = play(state, { type: "read_done" }, { type: "read_done" });
    // Step 3 presses a choice chip rather than typing.
    expect(state).toMatchObject({ step: 2, phase: "clicking", typed: 0, turnKey: undefined });
  });

  it("types the question instead when the chip it would press isn't offered", () => {
    expect(play(at(2, "clicking"), { type: "type_instead" })).toMatchObject({ phase: "typing", typed: 0 });
    expect(play(at(0, "typing"), { type: "type_instead" }).phase).toBe("typing");
  });

  it("ignores a settled turn unless it's waiting for one", () => {
    expect(play(at(0, "typing"), { type: "settled", turn: { state: "done" } }).phase).toBe("typing");
  });

  it("shows the rehearsed failure, presses Try again, and treats a second failure as real", () => {
    const retry = SEHAR_JOURNEY.steps.findIndex((step) => step.action.kind === "type" && step.action.simulate);
    let state = play(at(retry, "answering"), { type: "settled", turn: networkError });
    expect(state).toMatchObject({ phase: "recovering", rehearsed: true, hold: null });
    state = play(state, { type: "retried", since: 200 }, { type: "settled", turn: networkError });
    expect(state.hold).toEqual({ reason: "blocked", code: "network" });
    expect(resumeAsksAgain(state.hold)).toBe(true);
  });

  it("waits on a real failure, keeping the rate limit's retry time", () => {
    const limited = { state: "error" as const, error: { code: "rate_limited" as const, message: ERROR_COPY.rate_limited, retryAt: 5_000 } };
    expect(play(at(0, "answering"), { type: "settled", turn: limited }).hold).toEqual({ reason: "blocked", code: "rate_limited", retryAt: 5_000 });
  });

  it("holds when the answer is stopped, and asks again on resume", () => {
    const state = play(at(0, "answering"), { type: "settled", turn: { state: "stopped" } });
    expect(state.hold).toEqual({ reason: "stopped" });
    expect(play(state, { type: "retried", since: 300 })).toMatchObject({ phase: "answering", hold: null, since: 300 });
  });

  it("keeps the strongest reason to wait", () => {
    const paused = play(at(0, "reading"), { type: "hold", hold: { reason: "paused" } });
    expect(play(paused, { type: "hold", hold: { reason: "panel" } }).hold).toEqual({ reason: "paused" });
    expect(play(paused, { type: "release", reason: "panel" }).hold).toEqual({ reason: "paused" });
    expect(play(paused, { type: "release" }).hold).toBeNull();

    const panel = play(at(0, "reading"), { type: "hold", hold: { reason: "panel" } });
    expect(play(panel, { type: "hold", hold: { reason: "takeover" } }).hold).toEqual({ reason: "takeover" });

    const stopped = play(at(0, "answering"), { type: "settled", turn: { state: "stopped" } });
    expect(play(stopped, { type: "hold", hold: { reason: "paused" } }).hold).toEqual({ reason: "stopped" });
  });

  it("finishes after the last step and stays finished", () => {
    const last = SEHAR_JOURNEY.steps.length - 1;
    const done = play(at(last, "reading"), { type: "read_done" });
    expect(done.phase).toBe("finished");
    expect(play(done, { type: "hold", hold: { reason: "paused" } }, { type: "read_done" })).toEqual(done);
  });
});

describe("typingDelay", () => {
  it("types quickly and unevenly, pausing after spaces and punctuation", () => {
    const text = "Have we built a VR game? Yes.";
    const delays = [...text].map((_, index) => typingDelay(text, index));
    expect(delays.every((ms) => ms >= 35 && ms <= 180)).toBe(true);
    expect(typingDelay(text, 1)).toBeLessThanOrEqual(55);
    expect(typingDelay(text, text.indexOf("?") + 1)).toBeGreaterThanOrEqual(160);
    expect(new Set(delays).size).toBeGreaterThan(5);
    expect(typingDelay(text, 3)).toBe(typingDelay(text, 3));
  });
});

describe("readTimeMs", () => {
  it("gives more time for more to read, up to 10 seconds", () => {
    expect(readTimeMs({ blocks: [{ kind: "follow_ups", questions: ["Who worked on Admitly?"] }], projects: [], text: "" })).toBe(4_000);
    const many = Array.from({ length: 9 }, () => ({ kind: "follow_ups" as const, questions: ["x"] }));
    const brief = { kind: "not_recorded" as const, slug: "admitly", name: "Admitly", fields: [], logged: false };
    expect(readTimeMs({ blocks: [brief, brief], projects: [], text: "" })).toBe(6_000);
    // A 20-word brief adds 1.2 s.
    expect(readTimeMs({ blocks: [], projects: [], text: "word ".repeat(20) })).toBe(5_200);
    expect(readTimeMs({ blocks: [...many, ...Array.from({ length: 9 }, () => brief)], projects: [], text: "" })).toBe(10_000);
  });
});

describe("tourAnnouncement", () => {
  it("says the step and its point, or why the tour is waiting", () => {
    expect(tourAnnouncement(startTour(SEHAR_JOURNEY))).toMatch(/^Sehar's journey\. Sehar has a call/);
    expect(tourAnnouncement(at(0, "typing"))).toBe(`Step 1 of ${SEHAR_JOURNEY.steps.length}: ${SEHAR_JOURNEY.steps[0]?.caption}`);
    expect(tourAnnouncement({ ...at(0, "reading"), hold: { reason: "paused" } })).toBe("Paused.");
    expect(tourAnnouncement(at(0, "finished"))).toBe("Sehar's journey finished.");
  });
});
