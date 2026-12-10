import { describe, expect, it } from "vitest";
import { applyImportEvent, stateFromRun, type ImportState } from "./use-sheet-import";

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

describe("stateFromRun", () => {
  it("shows a running import's bar from its saved progress", () => {
    expect(stateFromRun({ status: "running", progress: { done: 4, total: 181, label: "Vocable" } })).toEqual({ phase: "running", label: "Vocable", done: 4, total: 181 });
    expect(stateFromRun({ status: "running" })).toEqual({ phase: "running", label: "Import in progress", done: 0, total: 0 });
  });

  it("turns a finished run into its result", () => {
    expect(stateFromRun({ status: "succeeded", summary })).toEqual({ phase: "done", summary });
    expect(stateFromRun({ status: "failed", error: "No tab" })).toEqual({ phase: "error", message: "No tab" });
    expect(stateFromRun(null)).toEqual({ phase: "idle" });
  });
});
