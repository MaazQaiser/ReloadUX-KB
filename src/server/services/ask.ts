import "server-only";
import type { AnswerFeedback, AskEvent, AskHistoryTurn } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { logger } from "@/server/logger";
import { setConversationFeedback } from "@/server/repositories/conversations";
import { insertGap } from "@/server/repositories/knowledge-gaps";
import { getClaude } from "@/server/ai/claude";
import { streamAgentAnswer, toDeltas } from "@/server/services/agent-answer";
import { streamPreviewAnswer } from "@/server/services/preview/answer";

const log = logger.child({ module: "ask" });

export interface StreamOptions {
  signal?: AbortSignal;
  /** Earlier turns of the conversation, for follow-up questions. */
  history?: readonly AskHistoryTurn[];
  /** Shortest time a preview status line stays up. Tests pass 0. */
  statusMinMs?: number;
}

export { toDeltas };

/**
 * Answers one question as a stream of events: by the agent when Claude is
 * connected, otherwise by the preview, which answers from the real records
 * with fixed rules (development without keys, e2e). Both emit the same events.
 */
export async function* streamAnswer(
  question: string,
  user: User,
  { signal, history = [], statusMinMs }: StreamOptions = {},
): AsyncGenerator<AskEvent> {
  const claude = getClaude();
  if (claude) {
    yield* streamAgentAnswer(claude, question, history, user, signal);
    return;
  }
  yield* streamPreviewAnswer(question, user, { signal, history, statusMinMs });
}

/**
 * Thumbs up/down on the asker's own answer. A thumbs down on a real (not
 * preview) answer becomes a knowledge gap for the review queue.
 * Returns false when the turn isn't theirs or doesn't exist.
 */
export async function recordAnswerFeedback(feedback: AnswerFeedback, user: User): Promise<boolean> {
  const turn = await setConversationFeedback(feedback.turn_id, user.id, { rating: feedback.rating, note: feedback.note });
  log.info("answer feedback", { turnId: feedback.turn_id, userId: user.id, rating: feedback.rating, found: Boolean(turn) });
  if (!turn) return false;
  if (feedback.rating === "down" && !turn.preview) {
    await insertGap({ question: turn.question, reason: "thumbs_down", note: feedback.note, turn_id: turn.turn_id, user_id: user.id });
  }
  return true;
}
