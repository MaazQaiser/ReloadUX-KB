"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SHEET_SYNC } from "@/lib/constants";
import { readNdjson } from "@/lib/ndjson";
import { runStatusResponseSchema, syncEventSchema, type RunStatusResponse, type SyncEvent, type SyncSummary } from "@/schemas/sheet-sync";

export type ImportState =
  | { phase: "idle" }
  | { phase: "running"; label: string; done: number; total: number }
  | { phase: "done"; summary: SyncSummary }
  | { phase: "error"; message: string };

const FAILURE_COPY: Record<number, string> = {
  401: "Your session ended. Sign in again, then retry.",
  403: "Only admins can run the import.",
  429: "Too many imports in a minute. Wait a moment, then retry.",
};

const LOST = "Lost touch with the server. The import keeps running there; refresh in a minute to see the result.";
// Polls that may fail in a row (a blip, a restart) before the panel gives up following.
const MAX_POLL_FAILURES = 5;

export function applyImportEvent(state: ImportState, event: SyncEvent): ImportState {
  switch (event.type) {
    case "status":
      return { phase: "running", label: event.label, done: state.phase === "running" ? state.done : 0, total: state.phase === "running" ? state.total : 0 };
    case "progress":
      return { phase: "running", label: event.name, done: event.done, total: event.total };
    case "done":
      return { phase: "done", summary: event.summary };
    case "error":
      return { phase: "error", message: event.message };
  }
}

/** The panel's state for the latest run as GET /api/google/import reports it. */
export function stateFromRun(run: RunStatusResponse["run"]): ImportState {
  if (!run) return { phase: "idle" };
  if (run.status === "running") {
    return { phase: "running", label: run.progress?.label || "Import in progress", done: run.progress?.done ?? 0, total: run.progress?.total ?? 0 };
  }
  if (run.status === "failed") return { phase: "error", message: run.error ?? "The import failed." };
  return run.summary ? { phase: "done", summary: run.summary } : { phase: "idle" };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Starts the import and follows its progress stream. When another import is
 * already going, or the stream drops, it follows the running import by
 * polling instead, so the bar shows whichever tab (or the CLI) started it.
 */
export function useSheetImport(onFinished: () => void) {
  const [state, setState] = useState<ImportState>({ phase: "idle" });
  const following = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const follow = useCallback(async () => {
    if (following.current) return;
    following.current = true;
    let failures = 0;
    try {
      while (mounted.current) {
        try {
          const response = await fetch("/api/google/import", { cache: "no-store" });
          if (!response.ok) throw new Error(`status ${response.status}`);
          const next = stateFromRun(runStatusResponseSchema.parse(await response.json()).run);
          failures = 0;
          if (!mounted.current) return;
          setState(next);
          if (next.phase !== "running") {
            onFinished();
            return;
          }
        } catch {
          failures += 1;
          if (failures >= MAX_POLL_FAILURES) {
            if (mounted.current) setState({ phase: "error", message: LOST });
            return;
          }
        }
        await wait(SHEET_SYNC.pollMs);
      }
    } finally {
      following.current = false;
    }
  }, [onFinished]);

  const start = useCallback(async () => {
    let current: ImportState = { phase: "running", label: "Starting", done: 0, total: 0 };
    setState(current);
    try {
      const response = await fetch("/api/google/import", { method: "POST" });
      if (!response.ok || !response.body) {
        setState({ phase: "error", message: FAILURE_COPY[response.status] ?? "The import couldn't start. Try again in a moment." });
        return;
      }
      for await (const raw of readNdjson(response.body)) {
        const event = syncEventSchema.safeParse(raw);
        if (!event.success) throw new Error("unexpected event from /api/google/import");
        if (event.data.type === "error" && event.data.code === "already_running") {
          void follow();
          return;
        }
        current = applyImportEvent(current, event.data);
        setState(current);
      }
    } catch {
      // The stream dropped or was garbled; the import goes on on the server, so follow it there.
    }
    if (current.phase === "running") void follow();
    else onFinished();
  }, [follow, onFinished]);

  return { state, start, follow };
}
