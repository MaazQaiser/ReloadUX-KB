import { describe, expect, it } from "vitest";
import { applyImportEvent, type ImportState } from "./use-sheet-import";

const summary = { rows: 2, updated: 1, created: 0, unchanged: 1, needsDecision: 0, skipped: 0, failed: [] };

describe("applyImportEvent", () => {
  it("keeps the count when a status line follows progress", () => {
    const running: ImportState = { phase: "running", label: "Vocable", done: 3, total: 9 };
    expect(applyImportEvent(running, { type: "status", label: "Saving" })).toEqual({ phase: "running", label: "Saving", done: 3, total: 9 });
  });

  it("moves through progress to done or error", () => {
    const idle: ImportState = { phase: "idle" };
    expect(applyImportEvent(idle, { type: "progress", done: 1, total: 2, name: "Vocable" })).toEqual({ phase: "running", label: "Vocable", done: 1, total: 2 });
    expect(applyImportEvent(idle, { type: "done", summary })).toEqual({ phase: "done", summary });
    expect(applyImportEvent(idle, { type: "error", message: "No sheet" })).toEqual({ phase: "error", message: "No sheet" });
  });
});
