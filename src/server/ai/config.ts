import "server-only";
import { MAX_HISTORY_TURNS } from "@/lib/constants";

/**
 * Every model name and limit the agent and search use, in one place
 * (CLAUDE.md: "model names, embedding model and limits come from config").
 */
export const AI_CONFIG = {
  agent: {
    model: "claude-haiku-5-5",
    // Haiku 5.5 defaults to medium; set it explicitly so a default change can't move answers.
    effort: "medium",
    maxTokens: 16_000,
    /** Tool calls allowed in one turn before the agent must answer with what it has. */
    maxToolCalls: 8,
    /** Model requests allowed in one turn (tool rounds, corrections and pauses together), so a turn can't loop until the timeout. */
    maxModelRequests: 12,
    /** Server-tool pauses resumed in one turn before giving up. */
    maxPauseTurns: 2,
    /** Longest answer text accepted, in words; the cards carry the detail. Longer answers go back to be cut down. */
    maxAnswerWords: 120,
    /** Wall-clock budget for one question, tools included. */
    timeoutMs: 60_000,
    /** Earlier turns sent with a follow-up question, newest last. */
    historyTurns: MAX_HISTORY_TURNS,
    // No refusal fallback: Haiku 5.5 has none server-side, so a decline ends the turn as "refused".
    maxRetries: 3,
  },
  voyage: {
    baseUrl: "https://api.voyageai.com/v1",
    embedModel: "voyage-4",
    dimensions: 1024,
    rerankModel: "rerank-3",
    /** Voyage allows 1,000 texts per call; smaller batches keep one failure cheap. */
    batchSize: 64,
    timeoutMs: 20_000,
    maxRetries: 3,
  },
  search: {
    /** What search_projects hands back, per SPEC.md. */
    topK: 5,
    /** Candidates gathered from vector and keyword search before reranking. */
    candidates: 30,
    /** How close a question must be to an approved one for its verified answer to be offered. */
    verifiedAnswerSimilarity: 0.82,
    /** The same bar by shared words, used when Voyage isn't connected. */
    verifiedAnswerOverlap: 0.6,
  },
  notionImport: {
    model: "claude-opus-5-5",
    // Mapping Notion's loose labels onto our tag lists needs judgement; medium is Opus 5.5's default, set explicitly.
    effort: "medium",
    /** Re-runs a safety decline on Anthropic's recommended model instead of failing the extraction. */
    fallbackBeta: "server-side-fallback-2026-07-01",
    maxTokens: 16_000,
    /** One page's extraction, thinking included. */
    timeoutMs: 180_000,
    /** Pages extracted at once; Notion reads stay one at a time. */
    concurrency: 3,
  },
  chunks: {
    /** About 300 to 800 tokens per chunk (SPEC.md), measured in characters at ~4 per token. */
    minChars: 1_200,
    maxChars: 3_200,
  },
} as const;
