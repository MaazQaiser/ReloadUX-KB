import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newTurn, type Turn } from "./ask-events";
import {
  clearAllThreads,
  clearThread,
  MAX_THREAD_CHARS,
  parseThread,
  readThread,
  saveThread,
  serializeThread,
  subscribeThreads,
  THREAD_VERSION,
  threadKey,
} from "./thread-storage";

const turn = (index: number, overrides: Partial<Turn> = {}): Turn => ({
  ...newTurn(`turn-${index}`, `Question ${index}`, [], 1_000 + index),
  state: "done",
  text: `Answer ${index}`,
  ...overrides,
});

const answered = turn(1, {
  verdict: "yes",
  projects: [
    {
      slug: "admitly",
      name: "Admitly",
      industry: "education",
      product_types: ["web_app"],
      why: "An admissions portal for a university.",
      links: [{ label: "Figma", url: "https://figma.com/file/admitly" }],
      year: 2024,
    },
  ],
  records: [{ slug: "admitly", name: "Admitly" }],
  blocks: [{ kind: "follow_ups", questions: ["Who worked on Admitly?"] }],
  turnId: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10",
  preview: true,
  history: [{ question: "Any education work?", answer: "Yes, four projects.", projects: ["admitly"] }],
});

describe("serializeThread and parseThread", () => {
  it("round-trips settled turns, including errors and the tour flag", () => {
    const failed = turn(2, { state: "error", text: "", error: { code: "rate_limited", message: "Slow down.", retryAt: 9_000 }, tour: true });
    const stopped = turn(3, { state: "stopped", text: "" });
    const raw = serializeThread([answered, failed, stopped]);
    expect(parseThread(raw)).toEqual([answered, failed, stopped]);
  });

  it("leaves out turns still streaming", () => {
    const raw = serializeThread([answered, turn(2, { state: "streaming", text: "Half an ans" })]);
    expect(parseThread(raw)?.map((kept) => kept.key)).toEqual(["turn-1"]);
    expect(serializeThread([turn(3, { state: "streaming" })])).toBeNull();
  });

  it("drops a thread saved by another version", () => {
    const raw = serializeThread([answered]) ?? "";
    const older = raw.replace(`"version":${THREAD_VERSION}`, `"version":${THREAD_VERSION - 1}`);
    expect(older).not.toEqual(raw);
    expect(parseThread(older)).toBeNull();
  });

  it("falls back to nothing for bad JSON or an unexpected shape, without throwing", () => {
    expect(parseThread(null)).toBeNull();
    expect(parseThread("{not json")).toBeNull();
    expect(parseThread("null")).toBeNull();
    expect(parseThread(JSON.stringify({ version: THREAD_VERSION, turns: "lots" }))).toBeNull();
    expect(parseThread(JSON.stringify({ version: THREAD_VERSION, turns: [{ ...answered, state: "streaming" }] }))).toBeNull();
    expect(parseThread(JSON.stringify({ version: THREAD_VERSION, turns: [{ ...answered, error: { code: "made_up", message: "?" } }] }))).toBeNull();
    expect(parseThread(JSON.stringify({ version: THREAD_VERSION, turns: [{ ...answered, blocks: [{ kind: "script" }] }] }))).toBeNull();
    expect(parseThread(JSON.stringify({ version: THREAD_VERSION, turns: [] }))).toBeNull();
  });

  it("drops the oldest turns past the size cap", () => {
    const long = (index: number) => turn(index, { text: "x".repeat(MAX_THREAD_CHARS / 4) });
    const raw = serializeThread([1, 2, 3, 4, 5, 6].map(long));
    expect(raw?.length).toBeLessThanOrEqual(MAX_THREAD_CHARS);
    expect(parseThread(raw)?.map((kept) => kept.key)).toEqual(["turn-4", "turn-5", "turn-6"]);
  });

  it("keeps nothing when even the newest turn is too big", () => {
    expect(serializeThread([turn(1, { text: "x".repeat(MAX_THREAD_CHARS) })])).toBeNull();
  });
});

/** sessionStorage for the node test run; `failWrites` acts like a full quota. */
function fakeStorage({ failWrites = false } = {}): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    key: (index) => Array.from(items.keys())[index] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new DOMException("Quota exceeded", "QuotaExceededError");
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
    clear: () => items.clear(),
  };
}

describe("saved threads", () => {
  let storage: Storage;
  beforeEach(() => {
    storage = fakeStorage();
    vi.stubGlobal("window", { sessionStorage: storage });
    clearAllThreads();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each user's thread under their own key", () => {
    saveThread(threadKey("sara"), [answered]);
    expect(readThread(threadKey("sara"))).toEqual([answered]);
    expect(readThread(threadKey("omar"))).toBeNull();
    expect(parseThread(storage.getItem(threadKey("sara")))).toEqual([answered]);
  });

  it("reads back what an earlier page saved", () => {
    storage.setItem(threadKey("sara"), serializeThread([answered]) ?? "");
    expect(readThread(threadKey("sara"))).toEqual([answered]);
  });

  it("tells subscribers when a thread is saved or cleared", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeThreads(onChange);
    saveThread(threadKey("sara"), [answered]);
    clearThread(threadKey("sara"));
    unsubscribe();
    saveThread(threadKey("sara"), [answered]);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("clears one thread, and saving nothing settled clears it too", () => {
    saveThread(threadKey("sara"), [answered]);
    clearThread(threadKey("sara"));
    expect(readThread(threadKey("sara"))).toBeNull();
    saveThread(threadKey("sara"), [answered]);
    saveThread(threadKey("sara"), [turn(2, { state: "streaming" })]);
    expect(storage.getItem(threadKey("sara"))).toBeNull();
  });

  it("signing out removes every saved thread and nothing else", () => {
    saveThread(threadKey("sara"), [answered]);
    saveThread(threadKey("omar"), [answered]);
    storage.setItem("theme", "dark");
    clearAllThreads();
    expect(storage.length).toBe(1);
    expect(storage.getItem("theme")).toBe("dark");
    expect(readThread(threadKey("sara"))).toBeNull();
  });

  it("a full quota doesn't throw, and leaves no out-of-date copy behind", () => {
    storage.setItem(threadKey("sara"), serializeThread([answered]) ?? "");
    vi.stubGlobal("window", { sessionStorage: { ...storage, setItem: fakeStorage({ failWrites: true }).setItem } });
    expect(() => saveThread(threadKey("sara"), [answered, turn(2)])).not.toThrow();
    expect(storage.getItem(threadKey("sara"))).toBeNull();
  });

  it("blocked storage reads as no thread", () => {
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    expect(readThread(threadKey("someone-new"))).toBeNull();
    expect(() => saveThread(threadKey("someone-new"), [answered])).not.toThrow();
    expect(() => clearAllThreads()).not.toThrow();
  });
});
