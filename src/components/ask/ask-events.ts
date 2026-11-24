import { MAX_HISTORY_ANSWER_LENGTH, MAX_HISTORY_PROJECTS, MAX_HISTORY_TURNS } from "@/lib/constants";
import type { AnswerBlock } from "@/schemas/answer-blocks";
import type {
  AnswerCriterion,
  AnswerProject,
  AnswerRecord,
  AnswerVerdict,
  AskErrorCode,
  AskEvent,
  AskHistoryTurn,
} from "@/schemas/answer";
import type { SavedTurn } from "@/schemas/chat";

/**
 * The Ask screen's turn state and how each stream event changes it. Kept
 * free of React so it can be tested on its own and reused by the chat
 * states page.
 */

export type TurnState = "streaming" | "done" | "stopped" | "error";

/** Server codes plus the failures only the browser sees. */
export type TurnErrorCode = AskErrorCode | "network" | "offline" | "incomplete" | "unauthenticated" | "forbidden" | "invalid" | "daily_limit";

export interface TurnError {
  code: TurnErrorCode;
  message: string;
  /** Rate limited: when asking again is allowed (epoch ms). */
  retryAt?: number;
}

export interface Turn {
  key: string;
  question: string;
  state: TurnState;
  /** When the question was sent, for the waiting states (epoch ms). */
  startedAt: number;
  /** The current step, while waiting. */
  status?: string;
  /** Every step so far, shown when an answer takes longer than usual. */
  steps: string[];
  verdict: AnswerVerdict | null;
  criteria?: AnswerCriterion[];
  projects: AnswerProject[];
  records: AnswerRecord[];
  blocks: AnswerBlock[];
  text: string;
  /** Set when the answer finishes; feedback is tied to it. */
  turnId?: string;
  /** A preview answer (no Claude key): its feedback isn't sent to the review queue. */
  preview?: boolean;
  error?: TurnError;
  /** The history this turn was asked with, so Try again asks exactly the same. */
  history: AskHistoryTurn[];
  /** Asked by the guided tour, which the server always answers with the preview. */
  tour?: boolean;
}

export function newTurn(key: string, question: string, history: AskHistoryTurn[], now = Date.now()): Turn {
  return { key, question, state: "streaming", startedAt: now, steps: [], verdict: null, projects: [], records: [], blocks: [], text: "", history };
}

/** A turn from a saved chat, as it was shown: the same answer, its feedback still tied to it. */
export function turnFromSaved({ turnId, question, answer, preview, askedAt }: SavedTurn): Turn {
  return {
    ...newTurn(turnId, question, [], askedAt),
    state: "done",
    verdict: answer.verdict,
    ...(answer.criteria && { criteria: answer.criteria }),
    projects: answer.projects,
    records: answer.records,
    blocks: answer.blocks,
    text: answer.text,
    turnId,
    preview,
  };
}

/** Sober, reassuring copy (Pulse voice): what happened, and that nothing was lost. */
export const ERROR_COPY: Record<TurnErrorCode, string> = {
  network: "I couldn't reach the server. Nothing was lost; check your connection and try again.",
  offline: "You're offline. Your question is still here; try again once you're back online.",
  server: "Something went wrong on my side. Nothing was lost, so it's safe to try again.",
  busy: "The assistant is busy right now. Try again in a minute.",
  unavailable: "The assistant is unavailable right now. Let an admin know, then try again later.",
  rate_limited: "You're asking faster than I can keep up.",
  daily_limit: "You've reached today's limit of questions. It frees up over the next 24 hours; your question is still here.",
  refused: "That question couldn't be answered. Try rephrasing it.",
  truncated: "The answer ran too long. Try a narrower question.",
  timeout: "That took too long to answer. Try a narrower question.",
  no_answer: "I couldn't put together an answer I could back up. Try rephrasing, or ask about one project at a time.",
  incomplete: "The answer was cut off before it finished. Try again.",
  unauthenticated: "Your session has expired. Reload the page to sign in again.",
  forbidden: "Your account can't ask questions yet. Ask an admin for access.",
  invalid: "That question couldn't be sent. Shorten it and try again.",
};

/** Failures that asking again could fix; the rest need the person to do something else. */
export function canRetry(error: TurnError): boolean {
  return !["unauthenticated", "forbidden", "invalid", "daily_limit"].includes(error.code);
}

const HTTP_CODES: Partial<Record<number, TurnErrorCode>> = { 400: "invalid", 401: "unauthenticated", 403: "forbidden", 429: "rate_limited" };
const MAX_RETRY_AFTER_S = 3600;

/** A failed /api/ask response as a turn error; Retry-After (seconds) sets when to try again, except for the daily limit. */
export function errorFromResponse(status: number, retryAfter: string | null, now = Date.now(), limit: string | null = null): TurnError {
  if (status === 429 && limit === "day") return { code: "daily_limit", message: ERROR_COPY.daily_limit };
  const code = HTTP_CODES[status] ?? "server";
  const seconds = Number(retryAfter);
  const retryAt =
    code === "rate_limited" ? now + 1000 * (Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, MAX_RETRY_AFTER_S) : 60) : undefined;
  return { code, message: ERROR_COPY[code], ...(retryAt && { retryAt }) };
}

/** How one stream event changes the turn. */
export function applyEvent(turn: Turn, event: AskEvent, now = Date.now()): Partial<Turn> {
  switch (event.type) {
    // Which saved chat the thread belongs to: use-ask keeps it; the turn itself doesn't change.
    case "chat":
      return {};
    case "status":
      return { status: event.label, steps: [...turn.steps, event.label] };
    case "answer":
      return { verdict: event.verdict, criteria: event.criteria, projects: event.projects, records: event.records, status: undefined };
    case "blocks":
      return { blocks: [...turn.blocks, ...event.blocks] };
    case "text":
      return { text: turn.text + event.delta };
    case "done":
      return { state: "done", turnId: event.turn_id, preview: event.preview, status: undefined };
    case "error": {
      const code = event.code ?? "server";
      const retryAt = event.retry_after_s ? now + event.retry_after_s * 1000 : undefined;
      return { state: "error", status: undefined, error: { code, message: event.message, ...(retryAt && { retryAt }) } };
    }
  }
}

/** Waits shorter than this show nothing: a flash of "thinking" reads slower than none (AI-native rule 18). */
export const STATUS_DELAY_MS = 400;
/** Past this, show every step so far, an estimate and Stop. */
export const LONG_WAIT_MS = 10_000;

export type WaitingStage = "hidden" | "status" | "long";

export function waitingStage(elapsedMs: number): WaitingStage {
  if (elapsedMs < STATUS_DELAY_MS) return "hidden";
  return elapsedMs < LONG_WAIT_MS ? "status" : "long";
}

/** The done line at the top of an answer: what was found, in a few words. */
export function doneLine(turn: Pick<Turn, "projects" | "records" | "blocks">): string {
  const count = turn.projects.length;
  const searched = turn.blocks.find((block) => block.kind === "search_scope");
  if (searched?.kind === "search_scope") return `Searched ${searched.checked} ${searched.checked === 1 ? "project" : "projects"}`;
  if (turn.blocks.some((block) => block.kind === "choices")) return "Found more than one match";
  const screens = turn.blocks.find((block) => block.kind === "screens");
  if (screens?.kind === "screens") return `Found ${screens.total} ${screens.total === 1 ? "screen" : "screens"}`;
  if (count > 0) return `Found ${count} ${count === 1 ? "project" : "projects"}`;
  if (turn.records[0]) return `Opened ${turn.records[0].name}`;
  return "Checked the records";
}

/** The last few answered turns, with the projects each showed, so "who worked on it?" makes sense. */
export function historyFrom(turns: readonly Turn[]): AskHistoryTurn[] {
  return turns
    .filter((turn) => turn.state === "done" && turn.text.trim())
    .slice(-MAX_HISTORY_TURNS)
    .map((turn) => ({
      question: turn.question,
      answer: turn.text.slice(0, MAX_HISTORY_ANSWER_LENGTH),
      ...(turn.records.length > 0 && { projects: turn.records.slice(0, MAX_HISTORY_PROJECTS).map((record) => record.slug) }),
    }));
}

/** The latest done turn's follow-ups and choices: only it offers them (Pulse: until the next question). */
export function latestSuggestions(turns: readonly Turn[]): { followUps: string[]; choices: { label: string; question: string }[] } {
  const last = turns.at(-1);
  if (!last || last.state !== "done") return { followUps: [], choices: [] };
  const followUps = last.blocks.flatMap((block) => (block.kind === "follow_ups" ? block.questions : []));
  const choices = last.blocks.flatMap((block) => (block.kind === "choices" ? block.options : []));
  return { followUps, choices };
}

/** What a screen reader hears when a turn ends: the verdict and how much came back. */
export function announcement(turn: Turn | undefined): string {
  if (!turn) return "";
  if (turn.state === "stopped") return "Stopped.";
  if (turn.state === "error") return "";
  if (turn.state !== "done") return turn.status ? `${turn.status}…` : "";
  const verdict = turn.verdict ? `${turn.verdict === "partly" ? "Partly" : turn.verdict === "yes" ? "Yes" : "No"}, ` : "";
  const count = turn.projects.length;
  const found = count > 0 ? `${count} ${count === 1 ? "project" : "projects"}` : turn.records[0] ? turn.records[0].name : "no projects";
  return `Answer ready: ${verdict}${found}.`;
}
