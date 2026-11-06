"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readNdjson } from "@/lib/ndjson";
import { askEventSchema } from "@/schemas/answer";
import { applyEvent, ERROR_COPY, errorFromResponse, historyFrom, newTurn, type Turn, type TurnError } from "./ask-events";

export type { Turn, TurnState } from "./ask-events";
export { historyFrom } from "./ask-events";

const OFFLINE: TurnError = { code: "offline", message: ERROR_COPY.offline };

/** Sends questions to /api/ask and folds the streamed events into a list of turns. */
export function useAsk() {
  const [turns, setTurns] = useState<Turn[]>([]);
  // Read inside ask() without making it change on every event.
  const turnsRef = useRef<Turn[]>([]);
  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);
  const controllerRef = useRef<AbortController | null>(null);

  const update = useCallback((key: string, change: (turn: Turn) => Partial<Turn>) => {
    setTurns((all) => all.map((turn) => (turn.key === key ? { ...turn, ...change(turn) } : turn)));
  }, []);

  const run = useCallback(
    async (turn: Turn) => {
      const { key } = turn;
      // Known offline: say so at once instead of waiting for the request to fail.
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        update(key, () => ({ state: "error", error: OFFLINE }));
        return;
      }
      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ question: turn.question, history: turn.history }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          update(key, () => ({ state: "error", error: errorFromResponse(response.status, response.headers.get("retry-after")) }));
          return;
        }
        let finished = false;
        for await (const raw of readNdjson(response.body)) {
          const event = askEventSchema.safeParse(raw);
          if (!event.success) throw new Error("unexpected event from /api/ask");
          if (event.data.type === "done" || event.data.type === "error") finished = true;
          const data = event.data;
          update(key, (current) => applyEvent(current, data));
        }
        // The stream closed without done or error: the answer was cut off.
        if (!finished) update(key, () => ({ state: "error", status: undefined, error: { code: "incomplete", message: ERROR_COPY.incomplete } }));
      } catch {
        if (controller.signal.aborted) update(key, () => ({ state: "stopped", status: undefined }));
        else {
          const error = typeof navigator !== "undefined" && !navigator.onLine ? OFFLINE : { code: "network" as const, message: ERROR_COPY.network };
          update(key, () => ({ state: "error", status: undefined, error }));
        }
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
      }
    },
    [update],
  );

  const ask = useCallback(
    async (question: string) => {
      const turn = newTurn(crypto.randomUUID(), question, historyFrom(turnsRef.current));
      setTurns((all) => [...all, turn]);
      await run(turn);
    },
    [run],
  );

  /** Asks a turn's question again, with the history it was first asked with. */
  const retry = useCallback(
    async (key: string) => {
      const previous = turnsRef.current.find((turn) => turn.key === key);
      if (!previous) return;
      const fresh = newTurn(key, previous.question, previous.history);
      setTurns((all) => all.map((turn) => (turn.key === key ? fresh : turn)));
      await run(fresh);
    },
    [run],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  /** New chat: stops any answer on its way and clears the thread. */
  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setTurns([]);
  }, []);

  const busy = turns.at(-1)?.state === "streaming";
  return { turns, ask, retry, stop, reset, busy };
}
