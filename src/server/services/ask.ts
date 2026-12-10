import "server-only";
import { FEEDBACK_REASON } from "@/lib/constants";
import type { AnswerFeedback, AskEvent, AskHistoryTurn } from "@/schemas/answer";
import type { StoredAnswer } from "@/schemas/chat";
import type { User } from "@/schemas/user";
import { logger } from "@/server/logger";
import { findCachedAnswer, setConversationFeedback } from "@/server/repositories/conversations";
import { findVisibleProjectsBySlugs, latestProjectChange } from "@/server/repositories/projects";
import { streamCachedAnswer } from "@/server/services/ask-cache";
import { insertGap } from "@/server/repositories/knowledge-gaps";
import { askUsesAgent } from "@/env";
import { getClaude } from "@/server/ai/claude";
import { streamAgentAnswer, toDeltas } from "@/server/services/agent-answer";
import { chatHistory, noteChatTurn, startOrContinueChat } from "@/server/services/chats";
import { streamPreviewAnswer } from "@/server/services/preview/answer";

const log = logger.child({ module: "ask" });

export interface StreamOptions {
  signal?: AbortSignal;
  /** Earlier turns of the conversation, for follow-up questions. */
  history?: readonly AskHistoryTurn[];
  /** Shortest time a preview status line stays up. Tests pass 0. */
  statusMinMs?: number;
  /** Answer with the preview even when Claude is connected (the guided tour). */
  previewOnly?: boolean;
  /**
   * Keep the turn in a saved chat: the one given when it's the asker's, or a
   * new one, announced with a chat event first. Off for the guided tour.
   */
  chat?: { id?: string };
}

export { toDeltas };

/**
 * Whether a saved answer still holds: no project has been added, edited or
 * removed since it was written, so a "no" can't hide a newer project and a
 * "partly" can't miss a better match, and every project it showed is still live.
 */
async function stillCurrent(answer: StoredAnswer, answeredAt: Date): Promise<boolean> {
  const changed = await latestProjectChange();
  if (changed && changed > answeredAt) return false;
  const slugs = answer.records.map((record) => record.slug);
  if (slugs.length === 0) return true;
  const projects = await findVisibleProjectsBySlugs(slugs);
  return projects.length === new Set(slugs).size;
}

/**
 * Answers one question as a stream of events: by the agent when Claude is
 * connected, otherwise by the preview, which answers from the real records
 * with fixed rules (development without keys, e2e, the guided tour). Both
 * emit the same events.
 */
export async function* streamAnswer(
  question: string,
  user: User,
  { signal, history: sentHistory = [], statusMinMs, previewOnly = false, chat }: StreamOptions = {},
): AsyncGenerator<AskEvent> {
  let chatId: string | undefined;
  // Without a saved chat (the guided tour, answered by the preview) the browser's history is all there is.
  let history: readonly AskHistoryTurn[] = sentHistory;
  if (chat) {
    const kept = await startOrContinueChat(user, question, chat.id);
    chatId = kept.chat.id;
    if (kept.chat.id !== chat.id) yield { type: "chat", chat_id: kept.chat.id };
    // A saved chat's history comes from the server's log, never the request (see chatHistory).
    history = kept.created ? [] : await chatHistory(user, kept.chat.id);
  }

  const claude = previewOnly || !askUsesAgent() ? null : getClaude();

  // Repeat questions replay the saved answer — no new search or agent/Notion import work.
  if (!previewOnly && history.length === 0) {
    const cached = await findCachedAnswer(user.id, question, { includePreview: !claude });
    if (cached && (await stillCurrent(cached.answer, cached.createdAt))) {
      log.info("ask cache hit", { userId: user.id });
      yield* streamCachedAnswer(question, user, cached.answer, cached.preview, { chatId, signal });
      if (chatId) await noteChatTurn(user, chatId);
      return;
    }
  }

  if (claude) yield* streamAgentAnswer(claude, question, history, user, signal, undefined, chatId);
  else yield* streamPreviewAnswer(question, user, { signal, history, statusMinMs, chatId });

  if (chatId) await noteChatTurn(user, chatId);
}

/**
 * Thumbs up/down on the asker's own answer. A thumbs down on a real (not
 * preview) answer becomes a knowledge gap for the review queue.
 * Returns false when the turn isn't theirs or doesn't exist.
 */
export async function recordAnswerFeedback(feedback: AnswerFeedback, user: User): Promise<boolean> {
  // A reason only means something with a thumbs down.
  const reason = feedback.rating === "down" ? feedback.reason : undefined;
  const turn = await setConversationFeedback(feedback.turn_id, user.id, { rating: feedback.rating, reason, note: feedback.note });
  log.info("answer feedback", { turnId: feedback.turn_id, userId: user.id, rating: feedback.rating, reason, found: Boolean(turn) });
  if (!turn) return false;
  if (feedback.rating === "down" && !turn.preview) {
    // The reason leads the gap's note, so the review queue reads "Wrong project: …" at a glance.
    const note = [reason && FEEDBACK_REASON.labels[reason], feedback.note].filter(Boolean).join(": ") || undefined;
    await insertGap({ question: turn.question, reason: "thumbs_down", note, turn_id: turn.turn_id, user_id: user.id });
  }
  return true;
}
