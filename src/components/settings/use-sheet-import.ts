"use client";

import { useCallback, useState } from "react";
import { readNdjson } from "@/lib/ndjson";
import { syncEventSchema, type SyncEvent, type SyncSummary } from "@/schemas/sheet-sync";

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

/** Starts the import on the server and follows its progress stream. */
export function useSheetImport(onFinished: () => void) {
  const [state, setState] = useState<ImportState>({ phase: "idle" });

  const start = useCallback(async () => {
    setState({ phase: "running", label: "Starting", done: 0, total: 0 });
    try {
      const response = await fetch("/api/google/import", { method: "POST" });
      if (!response.ok || !response.body) {
        setState({ phase: "error", message: FAILURE_COPY[response.status] ?? "The import couldn't start. Try again in a moment." });
        return;
      }
      let current: ImportState = { phase: "running", label: "Starting", done: 0, total: 0 };
      for await (const raw of readNdjson(response.body)) {
        const event = syncEventSchema.safeParse(raw);
        if (!event.success) throw new Error("unexpected event from /api/google/import");
        current = applyImportEvent(current, event.data);
        setState(current);
      }
      // Closed without done or error: the connection dropped, but the server keeps importing.
      if (current.phase === "running") {
        setState({ phase: "error", message: "Lost the connection. The import keeps running on the server; refresh in a minute to see the result." });
      }
    } catch {
      setState({ phase: "error", message: "Lost the connection. The import keeps running on the server; refresh in a minute to see the result." });
    } finally {
      onFinished();
    }
  }, [onFinished]);

  return { state, start };
}
