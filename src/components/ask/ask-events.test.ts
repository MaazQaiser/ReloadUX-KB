import { describe, expect, it } from "vitest";
import { MAX_HISTORY_ANSWER_LENGTH, MAX_HISTORY_PROJECTS, MAX_HISTORY_TURNS } from "@/lib/constants";
import {
  announcement,
  applyEvent,
  canRetry,
  doneLine,
  errorFromResponse,
  historyFrom,
  latestSuggestions,
  newTurn,
  turnFromSaved,
  waitingStage,
  type Turn,
} from "./ask-events";

const turn = (index: number, overrides: Partial<Turn> = {}): Turn => ({
  ...newTurn(String(index), `Question ${index}`, [], 0),
  state: "done",
  text: `Answer ${index}`,
  ...overrides,
});

describe("historyFrom", () => {
  it("keeps the newest finished turns that have an answer", () => {
    const turns = [
      ...Array.from({ length: MAX_HISTORY_TURNS + 2 }, (_, index) => turn(index)),
      turn(98, { state: "error", text: "" }),
      turn(99, { state: "streaming" }),
    ];
    const history = historyFrom(turns);
    expect(history).toHaveLength(MAX_HISTORY_TURNS);
    expect(history.at(-1)).toEqual({ question: `Question ${MAX_HISTORY_TURNS + 1}`, answer: `Answer ${MAX_HISTORY_TURNS + 1}` });
  });

  it("trims long answers and sends the projects a turn showed, so 'it' can be resolved", () => {
    const records = Array.from({ length: MAX_HISTORY_PROJECTS + 2 }, (_, index) => ({ slug: `p-${index}`, name: `P ${index}` }));
    const [entry] = historyFrom([turn(1, { text: "x".repeat(MAX_HISTORY_ANSWER_LENGTH + 50), records })]);
    expect(entry?.answer).toHaveLength(MAX_HISTORY_ANSWER_LENGTH);
    expect(entry?.projects).toHaveLength(MAX_HISTORY_PROJECTS);
  });
});

describe("applyEvent", () => {
  it("records each status as a step, then fills in the answer, blocks, text and done", () => {
    let current = newTurn("k", "Any education work?", [], 0);
    const apply = (event: Parameters<typeof applyEvent>[1]) => (current = { ...current, ...applyEvent(current, event, 1000) });
    apply({ type: "status", label: "Reading the question" });
    apply({ type: "status", label: "Searching 11 projects" });
    expect(current.steps).toEqual(["Reading the question", "Searching 11 projects"]);
    apply({ type: "answer", verdict: "yes", projects: [], records: [{ slug: "admitly", name: "Admitly" }] });
    apply({ type: "blocks", blocks: [{ kind: "follow_ups", questions: ["Who worked on Admitly?"] }] });
    apply({ type: "text", delta: "Yes." });
    apply({ type: "done", turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", preview: true });
    expect(current).toMatchObject({ state: "done", verdict: "yes", text: "Yes.", preview: true, status: undefined });
    expect(current.blocks).toHaveLength(1);
  });

  it("turns an error event into a typed error with a retry time", () => {
    const change = applyEvent(newTurn("k", "q", []), { type: "error", message: "Slow down.", code: "rate_limited", retry_after_s: 12 }, 1000);
    expect(change).toMatchObject({ state: "error", error: { code: "rate_limited", message: "Slow down.", retryAt: 13_000 } });
  });
});

describe("errorFromResponse", () => {
  it("maps HTTP statuses to plain messages and reads Retry-After", () => {
    expect(errorFromResponse(429, "12", 0)).toMatchObject({ code: "rate_limited", retryAt: 12_000 });
    // The daily limit has no countdown: it says so instead.
    expect(errorFromResponse(429, "80000", 0, "day")).toEqual({ code: "daily_limit", message: expect.stringContaining("today's limit") });
    expect(errorFromResponse(429, null, 0).retryAt).toBe(60_000);
    expect(errorFromResponse(401, null).code).toBe("unauthenticated");
    expect(errorFromResponse(502, null).code).toBe("server");
  });

  it("offers Try again only where asking again could help", () => {
    expect(canRetry(errorFromResponse(500, null))).toBe(true);
    expect(canRetry(errorFromResponse(403, null))).toBe(false);
  });
});

describe("latestSuggestions", () => {
  it("offers follow-ups and choices from the latest finished answer only", () => {
    const blocks = [
      { kind: "follow_ups" as const, questions: ["Who worked on Admitly?"] },
      { kind: "choices" as const, prompt: "Which?", options: [{ label: "A", question: "Tell me about A" }, { label: "B", question: "Tell me about B" }] },
    ];
    expect(latestSuggestions([turn(1, { blocks })])).toMatchObject({ followUps: ["Who worked on Admitly?"], choices: [{ label: "A" }, { label: "B" }] });
    expect(latestSuggestions([turn(1, { blocks }), turn(2, { state: "streaming" })])).toEqual({ followUps: [], choices: [] });
  });
});

describe("waiting and done", () => {
  it("shows nothing for short waits, the step after that, and more past ten seconds", () => {
    expect(waitingStage(200)).toBe("hidden");
    expect(waitingStage(1500)).toBe("status");
    expect(waitingStage(12_000)).toBe("long");
  });

  it("sums up what was found, and announces the verdict for screen readers", () => {
    const projects = [{ slug: "admitly", name: "Admitly", industry: "education", product_types: [], why: "education", links: [], source: "mock" as const }];
    const found = turn(1, { verdict: "yes", projects });
    expect(doneLine(found)).toBe("Found 1 project");
    expect(announcement(found)).toBe("Answer ready: Yes, 1 project.");
    expect(doneLine(turn(2, { records: [{ slug: "admitly", name: "Admitly" }] }))).toBe("Opened Admitly");
    const screens = { kind: "screens" as const, items: [{ slug: "ledgerly", name: "Ledgerly", url: "/api/files/x.jpg", nda: false }], total: 7 };
    expect(doneLine(turn(4, { records: [{ slug: "ledgerly", name: "Ledgerly" }], blocks: [screens] }))).toBe("Found 7 screens");
    expect(announcement(turn(3, { state: "stopped" }))).toBe("Stopped.");
  });
});

describe("turnFromSaved", () => {
  it("shows a saved turn as it was answered, its feedback still tied to it", () => {
    const answer = {
      verdict: "yes" as const,
      projects: [],
      records: [{ slug: "admitly", name: "Admitly" }],
      blocks: [{ kind: "follow_ups" as const, questions: ["Who worked on Admitly?"] }],
      text: "Yes. 1 education project on record.",
    };
    const saved = turnFromSaved({ turnId: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", question: "Any education work?", answer, preview: true, askedAt: 1_000 });
    expect(saved).toMatchObject({ key: saved.turnId, state: "done", startedAt: 1_000, verdict: "yes", text: answer.text, preview: true });
    expect(doneLine(saved)).toBe("Opened Admitly");
    expect(latestSuggestions([saved]).followUps).toEqual(["Who worked on Admitly?"]);
  });
});

