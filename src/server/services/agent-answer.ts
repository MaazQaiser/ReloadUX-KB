import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AskErrorCode, AskEvent } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { buildAnswerCards, type SubmittedAnswer } from "@/server/agent/answer";
import { AgentError, runAgent, type AgentFailure, type AgentUsage, type HistoryTurn } from "@/server/agent/loop";
import { PROMPT_VERSION } from "@/server/agent/prompts/system-v4";
import { logger } from "@/server/logger";
import { insertConversation } from "@/server/repositories/conversations";
import { listPeopleForForm } from "@/server/services/people";
import { listProjectOptions } from "@/server/services/projects";
import { getTagCatalog } from "@/server/services/tags";

const log = logger.child({ module: "agent-answer" });

const FAILURE_MESSAGES: Record<AgentFailure, string> = {
  refused: "That question couldn't be answered. Try rephrasing it.",
  truncated: "The answer ran too long. Try a narrower question.",
  no_answer: "I couldn't put together an answer I could back up. Try rephrasing, or ask about one project at a time.",
  timeout: "That took too long to answer. Try a narrower question.",
};
const BUSY_MESSAGE = "The assistant is busy right now. Try again in a minute.";
const UNAVAILABLE_MESSAGE = "The assistant is unavailable right now. Let an admin know, then try again later.";
const GENERIC_MESSAGE = "Something went wrong while answering. Try again in a moment.";

/** What happened in a turn, for callers that measure it (the eval runner). */
export interface TurnSummary {
  turnId: string;
  toolsCalled: string[];
  usage: AgentUsage;
  latencyMs: number;
  /** Set when the turn ended without an answer: an agent outcome, or "error" for API and infrastructure failures. */
  failure?: AgentFailure | "error";
}

/**
 * Claude can't be used until an admin acts: the account is out of credit, or the
 * key is wrong or lacks access. Asking again won't help, so it isn't "something went wrong".
 */
function unavailableReason(error: unknown): "anthropic_billing" | "anthropic_auth" | null {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return "anthropic_auth";
  if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) return "anthropic_billing";
  return null;
}

/** Splits text into word-sized deltas, keeping the spaces, so joined deltas equal the text. */
export function toDeltas(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [];
}

/**
 * One question answered by the agent, as the same event stream the preview
 * uses: status lines while tools run, then the verdict and cards, then the
 * text, then done. Every turn is logged, answered or not.
 */
export async function* streamAgentAnswer(
  client: Anthropic,
  question: string,
  history: readonly HistoryTurn[],
  user: User,
  signal?: AbortSignal,
  observe?: (summary: TurnSummary) => void,
  /** The saved chat this turn belongs to; the shown answer is logged with it so the chat reopens as it was. */
  chatId?: string,
): AsyncGenerator<AskEvent> {
  const turnId = crypto.randomUUID();
  const startedAt = Date.now();
  const [catalog, library, people] = await Promise.all([getTagCatalog(), listProjectOptions(), listPeopleForForm()]);
  let answer: SubmittedAnswer | null = null;
  let toolsCalled: string[] = [];
  let usage: AgentUsage = { input: 0, output: 0, models: [] };
  let failure: { message: string; code: AskErrorCode } | null = null;
  let failureKind: TurnSummary["failure"];

  yield { type: "status", label: "Reading the question" };
  try {
    for await (const event of runAgent({ client, question, history, user, turnId, catalog, library, people: people.map((person) => person.name), signal })) {
      if (event.type === "status") yield { type: "status", label: event.label };
      else ({ answer, toolsCalled, usage } = event);
    }
  } catch (error) {
    if (signal?.aborted) return;
    failureKind = error instanceof AgentError ? error.kind : "error";
    const unavailable = unavailableReason(error);
    if (unavailable) failure = { message: UNAVAILABLE_MESSAGE, code: "unavailable" };
    else if (error instanceof AgentError) failure = { message: FAILURE_MESSAGES[error.kind], code: error.kind };
    else if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) failure = { message: BUSY_MESSAGE, code: "busy" };
    else failure = { message: GENERIC_MESSAGE, code: "server" };
    log.error("agent turn failed", { turnId, userId: user.id, kind: error instanceof AgentError ? error.kind : undefined, reason: unavailable ?? undefined, error });
  }

  const cards = answer ? await buildAnswerCards(answer) : { projects: [], records: [] };
  // Logged before the reply finishes so feedback on this turn always finds it.
  await insertConversation({
    turn_id: turnId,
    user_id: user.id,
    question,
    verdict: answer?.verdict ?? null,
    project_slugs: cards.projects.map((project) => project.slug),
    tools_called: toolsCalled,
    latency_ms: Date.now() - startedAt,
    input_tokens: usage.input,
    output_tokens: usage.output,
    preview: false,
    ...(answer &&
      !failure && {
        chat_id: chatId,
        answer: { verdict: answer.verdict, projects: cards.projects, records: cards.records, blocks: [], text: answer.answer },
      }),
    created_at: new Date(startedAt),
  });
  log.info("agent turn", { turnId, prompt: PROMPT_VERSION, tools: toolsCalled, projects: cards.records.length, ms: Date.now() - startedAt, ...usage });
  observe?.({ turnId, toolsCalled, usage, latencyMs: Date.now() - startedAt, failure: failureKind });

  if (!answer || failure) {
    yield { type: "error", ...(failure ?? { message: GENERIC_MESSAGE, code: "server" }) };
    return;
  }
  yield { type: "answer", verdict: answer.verdict, projects: cards.projects, records: cards.records };
  for (const delta of toDeltas(answer.answer)) yield { type: "text", delta };
  yield { type: "done", turn_id: turnId, preview: false };
}
