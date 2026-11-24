"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ASK_LIMIT_HEADER } from "@/lib/constants";
import { readNdjson } from "@/lib/ndjson";
import { askEventSchema } from "@/schemas/answer";
import { applyEvent, ERROR_COPY, errorFromResponse, historyFrom, newTurn, type Turn, type TurnError } from "./ask-events";

export type { Turn, TurnState } from "./ask-events";
export { historyFrom } from "./ask-events";

const OFFLINE: TurnError = { code: "offline", message: ERROR_COPY.offline };
const NETWORK: TurnError = { code: "network", message: ERROR_COPY.network };
const NO_TURNS: readonly Turn[] = [];

/** How long a rehearsed connection drop "tries" before failing, so it reads like the real thing. */
export const SIMULATED_FAILURE_MS = 1200;

export interface AskOptions {
  /** Asked by the guided tour. */
  tour?: boolean;
  /** The tour's rehearsed failure: shows the network error without sending anything. Try again asks for real. */
  simulate?: "network";
}

/** Waits, unless the answer is stopped first. Resolves true when it ran to the end. */
function wait(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(true), ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

/** Puts the open chat in the address without a navigation, so reload, Back and a copied link all come back to it. */
function showChatInAddress(chatId: string | undefined) {
  const url = chatId ? `/?chat=${encodeURIComponent(chatId)}` : "/";
  if (`${window.location.pathname}${window.location.search}` !== url) window.history.replaceState(null, "", url);
}

/**
 * Sends questions to /api/ask and folds the streamed events into a list of
 * turns. The thread is a saved chat on the server: it starts from the chat
 * the page opened (if any), the server starts one with the first question,
 * and its id rides along with every question after that.
 */
export function useAsk({ initialTurns = NO_TURNS, chatId: openedChat }: { initialTurns?: readonly Turn[]; chatId?: string } = {}) {
  const [turns, setTurns] = useState<readonly Turn[]>(initialTurns);
  const [chatId, setChatId] = useState(openedChat);
  // Read inside run() without making it change when a chat starts.
  const chatRef = useRef(openedChat);
  // Read inside ask() without making it change on every event.
  const turnsRef = useRef<readonly Turn[]>(initialTurns);
  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);
  const controllerRef = useRef<AbortController | null>(null);

  const update = useCallback(
    (key: string, change: (turn: Turn) => Partial<Turn>) => {
      setTurns((all) => all.map((turn) => (turn.key === key ? { ...turn, ...change(turn) } : turn)));
    },
    [],
  );

  const run = useCallback(
    async (turn: Turn, simulate?: AskOptions["simulate"]) => {
      const { key } = turn;
      // Known offline: say so at once instead of waiting for the request to fail.
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        update(key, () => ({ state: "error", error: OFFLINE }));
        return;
      }
      const controller = new AbortController();
      controllerRef.current = controller;
      if (simulate) {
        const failed = await wait(SIMULATED_FAILURE_MS, controller.signal);
        update(key, () => (failed ? { state: "error", status: undefined, error: NETWORK } : { state: "stopped", status: undefined }));
        if (controllerRef.current === controller) controllerRef.current = null;
        return;
      }
      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          // A tour question is never kept in a chat; any other carries the chat it continues.
          body: JSON.stringify({
            question: turn.question,
            history: turn.history,
            ...(turn.tour ? { tour: true } : chatRef.current && { chat_id: chatRef.current }),
          }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          update(key, () => ({ state: "error", error: errorFromResponse(response.status, response.headers.get("retry-after"), Date.now(), response.headers.get(ASK_LIMIT_HEADER)) }));
          return;
        }
        let finished = false;
        for await (const raw of readNdjson(response.body)) {
          const event = askEventSchema.safeParse(raw);
          if (!event.success) throw new Error("unexpected event from /api/ask");
          if (event.data.type === "done" || event.data.type === "error") finished = true;
          const data = event.data;
          if (data.type === "chat") {
            chatRef.current = data.chat_id;
            setChatId(data.chat_id);
            showChatInAddress(data.chat_id);
          }
          update(key, (current) => applyEvent(current, data));
        }
        // The stream closed without done or error: the answer was cut off.
        if (!finished) update(key, () => ({ state: "error", status: undefined, error: { code: "incomplete", message: ERROR_COPY.incomplete } }));
      } catch {
        if (controller.signal.aborted) update(key, () => ({ state: "stopped", status: undefined }));
        else {
          const error = typeof navigator !== "undefined" && !navigator.onLine ? OFFLINE : NETWORK;
          update(key, () => ({ state: "error", status: undefined, error }));
        }
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
      }
    },
    [update],
  );

  /** Adds the question to the thread and starts answering it. Returns the new turn's key; run() reports its own failures. */
  const ask = useCallback(
    (question: string, { tour, simulate }: AskOptions = {}): string => {
      const turn: Turn = { ...newTurn(crypto.randomUUID(), question, historyFrom(turnsRef.current)), ...(tour && { tour }) };
      setTurns((all) => [...all, turn]);
      void run(turn, simulate);
      return turn.key;
    },
    [run],
  );

  /** Asks a turn's question again, with the history it was first asked with. */
  const retry = useCallback(
    async (key: string) => {
      const previous = turnsRef.current.find((turn) => turn.key === key);
      if (!previous) return;
      const fresh: Turn = { ...newTurn(key, previous.question, previous.history), ...(previous.tour && { tour: true }) };
      setTurns((all) => all.map((turn) => (turn.key === key ? fresh : turn)));
      await run(fresh);
    },
    [run],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  /** New chat: stops any answer on its way and starts a fresh thread. The old chat stays in Recent chats. */
  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setTurns(NO_TURNS);
    chatRef.current = undefined;
    setChatId(undefined);
    showChatInAddress(undefined);
  }, []);

  const busy = turns.at(-1)?.state === "streaming";
  return { turns, ask, retry, stop, reset, busy, chatId };
}
