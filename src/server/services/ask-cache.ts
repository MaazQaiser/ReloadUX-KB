import "server-only";
import { CACHE_TOOL } from "@/lib/constants";
import type { AskEvent } from "@/schemas/answer";
import type { StoredAnswer } from "@/schemas/chat";
import type { User } from "@/schemas/user";
import { insertConversation } from "@/server/repositories/conversations";

/** Replays a stored answer as the same NDJSON events the client already handles. */
export async function* streamCachedAnswer(
  question: string,
  user: User,
  answer: StoredAnswer,
  preview: boolean,
  { chatId, signal, startedAt = Date.now() }: { chatId?: string; signal?: AbortSignal; startedAt?: number } = {},
): AsyncGenerator<AskEvent> {
  const turnId = crypto.randomUUID();
  yield { type: "status", label: "Showing your previous answer" };
  if (signal?.aborted) return;

  await insertConversation({
    turn_id: turnId,
    user_id: user.id,
    question,
    verdict: answer.verdict,
    project_slugs: answer.records.map((record) => record.slug),
    tools_called: [CACHE_TOOL],
    latency_ms: Date.now() - startedAt,
    preview,
    chat_id: chatId,
    answer,
    created_at: new Date(startedAt),
  });

  yield {
    type: "answer",
    verdict: answer.verdict,
    projects: answer.projects,
    records: answer.records,
    ...(answer.criteria && { criteria: answer.criteria }),
  };
  if (answer.blocks.length > 0) yield { type: "blocks", blocks: answer.blocks };
  yield { type: "text", delta: answer.text };
  yield { type: "done", turn_id: turnId, preview };
}
