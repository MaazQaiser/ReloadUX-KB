import { z } from "zod";
import {
  answerCriterionSchema,
  answerProjectSchema,
  answerRecordSchema,
  answerVerdictSchema,
  askRequestSchema,
} from "@/schemas/answer";
import { answerBlockSchema } from "@/schemas/answer-blocks";
import { ERROR_COPY, type Turn, type TurnErrorCode } from "./ask-events";

/**
 * Keeps the Ask thread for the rest of the tab's visit, so opening a project
 * and coming back finds the conversation where it was left. sessionStorage
 * ends with the tab, and the key carries the user's id, so someone else
 * signing in on the same tab never sees it. Turns still streaming are never
 * kept: there is nothing settled to show for them yet.
 */

const KEY_PREFIX = "reloadux:ask-thread:";
/** Bump when the stored shape changes: an older thread is then dropped, never misread. */
export const THREAD_VERSION = 1;
/** Roughly 200 KB of JSON; past it the oldest turns go first. */
export const MAX_THREAD_CHARS = 200_000;

export const threadKey = (userId: string) => `${KEY_PREFIX}${userId}`;

// What's read back is untrusted: anything in the tab can write to sessionStorage.
const turnErrorSchema = z.object({
  code: z.custom<TurnErrorCode>((code) => typeof code === "string" && Object.hasOwn(ERROR_COPY, code)),
  message: z.string(),
  retryAt: z.number().optional(),
});

const storedTurnSchema: z.ZodType<Turn> = z.object({
  key: z.string().min(1),
  question: z.string(),
  state: z.enum(["done", "stopped", "error"]),
  startedAt: z.number(),
  status: z.string().optional(),
  steps: z.array(z.string()),
  verdict: answerVerdictSchema.nullable(),
  criteria: z.array(answerCriterionSchema).optional(),
  projects: z.array(answerProjectSchema),
  records: z.array(answerRecordSchema),
  blocks: z.array(answerBlockSchema),
  text: z.string(),
  turnId: z.string().optional(),
  preview: z.boolean().optional(),
  error: turnErrorSchema.optional(),
  history: askRequestSchema.shape.history,
  tour: z.boolean().optional(),
});

const storedThreadSchema = z.object({ version: z.literal(THREAD_VERSION), turns: z.array(storedTurnSchema) });

/** The settled turns as stored JSON, oldest dropped to fit; null when nothing is left to keep. */
function fit(turns: readonly Turn[], maxChars: number): { raw: string; kept: Turn[] } | null {
  const settled = turns.filter((turn) => turn.state !== "streaming");
  const parts = settled.map((turn) => JSON.stringify(turn));
  const head = `{"version":${THREAD_VERSION},"turns":[`;
  const tail = "]}";
  // Each part costs its length plus a comma; one comma too many is harmless for "roughly".
  let size = head.length + tail.length + parts.reduce((sum, part) => sum + part.length + 1, 0);
  let start = 0;
  for (const part of parts) {
    if (size <= maxChars) break;
    size -= part.length + 1;
    start += 1;
  }
  if (start >= parts.length) return null;
  return { raw: `${head}${parts.slice(start).join(",")}${tail}`, kept: settled.slice(start) };
}

export function serializeThread(turns: readonly Turn[], maxChars = MAX_THREAD_CHARS): string | null {
  return fit(turns, maxChars)?.raw ?? null;
}

/** A stored thread read back, or null for anything missing, old or malformed. Never throws. */
export function parseThread(raw: string | null): Turn[] | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    // Not JSON: treated like no thread at all, which is the safe fallback.
    return null;
  }
  const parsed = storedThreadSchema.safeParse(data);
  return parsed.success && parsed.data.turns.length > 0 ? parsed.data.turns : null;
}

// Storage can be missing (server render) or throw (blocked in private modes), and a write can hit the
// quota. Each of those only means the thread isn't kept past this page, which is the old behaviour.
function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function getItem(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function removeItem(key: string) {
  try {
    storage()?.removeItem(key);
  } catch {
    // Blocked storage held nothing to remove.
  }
}

/** The last thread read or written per key, so useSyncExternalStore gets the same array until it changes. */
const cache = new Map<string, Turn[] | null>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function subscribeThreads(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** The saved thread for this key, or null. Only this module writes it, so after the first read the cache is current. */
export function readThread(key: string): Turn[] | null {
  if (!cache.has(key)) cache.set(key, parseThread(getItem(key)));
  return cache.get(key) ?? null;
}

export function saveThread(key: string, turns: readonly Turn[]) {
  const fitted = fit(turns, MAX_THREAD_CHARS);
  if (!fitted) return clearThread(key);
  try {
    storage()?.setItem(key, fitted.raw);
  } catch {
    // Full or blocked: drop the older copy so a reload can't bring back a thread that's out of date.
    removeItem(key);
  }
  cache.set(key, fitted.kept);
  notify();
}

export function clearThread(key: string) {
  removeItem(key);
  cache.set(key, null);
  notify();
}

/** Signing out forgets every saved thread in this tab, whoever it belonged to. */
export function clearAllThreads() {
  const store = storage();
  if (store) {
    try {
      const keys = Array.from({ length: store.length }, (_, index) => store.key(index));
      for (const key of keys) if (key?.startsWith(KEY_PREFIX)) store.removeItem(key);
    } catch {
      // Blocked storage held no threads.
    }
  }
  cache.clear();
  notify();
}
