import { z } from "zod";
import {
  ANSWER_VERDICT,
  FEEDBACK_REASON,
  MAX_ANSWER_BLOCKS,
  MAX_FEEDBACK_NOTE_LENGTH,
  MAX_HISTORY_ANSWER_LENGTH,
  MAX_HISTORY_PROJECTS,
  MAX_HISTORY_TURNS,
  MAX_QUESTION_LENGTH,
} from "@/lib/constants";
import { answerBlockSchema } from "./answer-blocks";
import { idSchema, imageUrlSchema, linkSchema, shortTextSchema, slugSchema } from "./common";
import { industrySchema, productTypeSchema, projectSourceSchema } from "./tags";

export const answerVerdictSchema = z.enum(ANSWER_VERDICT.keys);

export const askRequestSchema = z.object({
  question: z.string().trim().min(1, "Type a question first.").max(MAX_QUESTION_LENGTH),
  /** Earlier turns of this conversation, oldest first, so follow-up questions can refer back. */
  history: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
        answer: z.string().trim().min(1).max(MAX_HISTORY_ANSWER_LENGTH),
        /** The projects that turn showed, so "who worked on it?" knows what "it" is. */
        projects: z.array(slugSchema).max(MAX_HISTORY_PROJECTS).optional(),
      }),
    )
    .max(MAX_HISTORY_TURNS)
    .default([]),
  /** A guided-tour question: always answered by the preview, so the tour plays the same way every time and costs nothing. */
  tour: z.boolean().optional(),
  /** The saved chat this question continues; a new chat is started without one. */
  chat_id: idSchema.optional(),
});

/** A project card in an answer: enough to judge the match without opening the record. */
export const answerProjectSchema = z.object({
  slug: slugSchema,
  name: shortTextSchema,
  industry: industrySchema,
  product_types: z.array(productTypeSchema),
  why: shortTextSchema,
  links: z.array(linkSchema),
  /** The project's cover screenshot: our own file route today, an https image host once R2 lands. */
  cover_url: imageUrlSchema.optional(),
  client_name: shortTextSchema.optional(),
  /** Status label, such as "delivered". */
  status: shortTextSchema.optional(),
  /** Delivery year, or start year while it's ongoing. */
  year: z.number().int().min(1990).max(2100).optional(),
  nda: z.boolean().optional(),
  lead_designer: shortTextSchema.optional(),
  /**
   * Where the record came from. Defaults to mock so older saved chats and
   * fixtures still parse; Notion-approved projects set notion. Same Ask UI
   * for both — only the source field differs.
   */
  source: projectSourceSchema.default("mock"),
});

/** A record the answer drew on, listed so people can click through and verify (answer rule 5). */
export const answerRecordSchema = z.object({
  slug: slugSchema,
  name: shortTextSchema,
});

/** For "partly": which parts of the question the records cover and which they don't. */
export const answerCriterionSchema = z.object({ label: shortTextSchema, met: z.boolean() });

/**
 * Why a turn failed, so the client can say what happened and offer the right
 * way back. The client adds its own (network, offline) for failures it sees.
 */
export const ASK_ERROR_CODES = ["server", "busy", "refused", "truncated", "timeout", "no_answer", "rate_limited", "unavailable"] as const;
export const askErrorCodeSchema = z.enum(ASK_ERROR_CODES);

/**
 * One line of the /api/ask NDJSON stream. The verdict and cards arrive first,
 * then the rich blocks, then the prose, so the answer opens the way the
 * answer rules require.
 */
export const askEventSchema = z.discriminatedUnion("type", [
  // Sent first when the question started a new saved chat, so the client can keep its address.
  z.object({ type: z.literal("chat"), chat_id: idSchema }),
  z.object({ type: z.literal("status"), label: shortTextSchema }),
  z.object({
    type: z.literal("answer"),
    verdict: answerVerdictSchema.nullable(),
    projects: z.array(answerProjectSchema),
    records: z.array(answerRecordSchema),
    criteria: z.array(answerCriterionSchema).max(6).optional(),
  }),
  z.object({ type: z.literal("blocks"), blocks: z.array(answerBlockSchema).max(MAX_ANSWER_BLOCKS) }),
  z.object({ type: z.literal("text"), delta: z.string() }),
  z.object({ type: z.literal("done"), turn_id: z.uuid(), preview: z.boolean() }),
  z.object({
    type: z.literal("error"),
    message: shortTextSchema,
    code: askErrorCodeSchema.optional(),
    retry_after_s: z.number().int().min(1).max(3600).optional(),
  }),
]);

export const feedbackReasonSchema = z.enum(FEEDBACK_REASON.keys);

export const answerFeedbackSchema = z.object({
  turn_id: z.uuid(),
  rating: z.enum(["up", "down"]),
  /** What was wrong, for a thumbs down. */
  reason: feedbackReasonSchema.optional(),
  note: z.string().trim().max(MAX_FEEDBACK_NOTE_LENGTH).optional(),
});

export type AnswerVerdict = z.infer<typeof answerVerdictSchema>;
export type AnswerProject = z.infer<typeof answerProjectSchema>;
export type AnswerRecord = z.infer<typeof answerRecordSchema>;
export type AnswerCriterion = z.infer<typeof answerCriterionSchema>;
export type AskErrorCode = z.infer<typeof askErrorCodeSchema>;
export type AskEvent = z.infer<typeof askEventSchema>;
export type AskHistoryTurn = z.infer<typeof askRequestSchema>["history"][number];
export type AnswerFeedback = z.infer<typeof answerFeedbackSchema>;
export type FeedbackReason = z.infer<typeof feedbackReasonSchema>;
