import { describe, expect, it } from "vitest";
import { clipWords, outlineEntries, rowHeight, type OutlineTurn } from "./outline";

const turn = (overrides: Partial<OutlineTurn>): OutlineTurn => ({ key: "a", question: "Have we built any education platforms?", state: "done", verdict: null, text: "", ...overrides });

describe("outlineEntries", () => {
  it("sums an answer up as its verdict and headline, without formatting", () => {
    const [entry] = outlineEntries([
      turn({ verdict: "yes", text: "**4 education projects**, newest first.\n\n**Where to start.** Shiftready has the fullest record." }),
    ]);
    expect(entry).toEqual({ key: "a", question: "Have we built any education platforms?", summary: "Yes · 4 education projects, newest first." });
  });

  it("doesn't repeat a verdict the answer already opens with", () => {
    expect(outlineEntries([turn({ verdict: "partly", text: "Partly. Two projects come close." })])[0]?.summary).toBe("Partly · Two projects come close.");
  });

  it("uses the headline alone when there's no verdict, and says so plainly while waiting or after a failure", () => {
    expect(outlineEntries([turn({ text: "**Admitly**: an education web app." })])[0]?.summary).toBe("Admitly: an education web app.");
    expect(outlineEntries([turn({ state: "streaming" })])[0]?.summary).toBe("Answering…");
    expect(outlineEntries([turn({ state: "error" })])[0]?.summary).toBe("Couldn't answer · Try again");
    expect(outlineEntries([turn({ state: "stopped" })])[0]?.summary).toBe("Stopped");
    expect(outlineEntries([turn({})])[0]?.summary).toBe("Answered");
  });

  it("clips a long headline on a word", () => {
    const long = "Admitly: an education web app and dashboard for Northgate University (fictional), delivered in June 2025 after 24 weeks.";
    const summary = outlineEntries([turn({ text: long })])[0]?.summary ?? "";
    expect(summary.length).toBeLessThanOrEqual(71);
    expect(summary.endsWith("…")).toBe(true);
    expect(summary).toBe("Admitly: an education web app and dashboard for Northgate University…");
  });
});

describe("clipWords and rowHeight", () => {
  it("leaves short text alone", () => {
    expect(clipWords("Short.")).toBe("Short.");
  });

  it("packs rows closer only when the rail would grow past 60% of the screen", () => {
    expect(rowHeight(4)).toBe("min(12px, calc(60vh / 4))");
    expect(rowHeight(0)).toBe("min(12px, calc(60vh / 1))");
  });
});
