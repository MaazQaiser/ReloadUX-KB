import { z } from "zod";
import { MAX_ANSWER_BLOCKS } from "@/lib/constants";
import { answerBlockSchema } from "./answer-blocks";
import { answerCriterionSchema, answerProjectSchema, answerRecordSchema, answerVerdictSchema } from "./answer";
import { actorSchema, idSchema } from "./common";

/**
 * A saved Ask conversation (SPEC decisions log, 2026-11-10): kept on the
 * server until its owner deletes it, and private to them. Its turns live in
 * conversations, each with the answer the person saw.
 */

export const CHAT_TITLE_MAX = 120;

export const chatTitleSchema = z.string().trim().min(1, "Give the chat a name.").max(CHAT_TITLE_MAX, `Keep the name under ${CHAT_TITLE_MAX} characters.`);

export const chatSchema = z.object({
  id: idSchema,
  user_id: idSchema,
  title: chatTitleSchema,
  created_at: z.date(),
  last_turn_at: z.date(),
  updated_by: actorSchema,
  updated_at: z.date(),
  deleted_at: z.date().optional(),
});

export type Chat = z.infer<typeof chatSchema>;

/** What a turn showed, stored with it so the chat reopens exactly as it was. Every part is built from records, never by a model. */
export const storedAnswerSchema = z.object({
  verdict: answerVerdictSchema.nullable(),
  criteria: z.array(answerCriterionSchema).max(6).optional(),
  projects: z.array(answerProjectSchema),
  records: z.array(answerRecordSchema),
  blocks: z.array(answerBlockSchema).max(MAX_ANSWER_BLOCKS),
  text: z.string().max(20_000),
});

export type StoredAnswer = z.infer<typeof storedAnswerSchema>;

/** A turn as it was saved: enough to show it again exactly. */
export interface SavedTurn {
  turnId: string;
  question: string;
  answer: StoredAnswer;
  preview: boolean;
  /** When it was asked (epoch ms). */
  askedAt: number;
}

/** One row in Recent chats. */
export const chatSummarySchema = z.object({ id: idSchema, title: chatTitleSchema, last_turn_at: z.date() });
export type ChatSummary = z.infer<typeof chatSummarySchema>;

// What the Recent chats panel sends.
export const renameChatInputSchema = z.object({ id: idSchema, title: chatTitleSchema });
export const chatIdInputSchema = z.object({ id: idSchema });
/** Older chats than this moment (the last one shown), for "Show older". */
export const listChatsInputSchema = z.object({ before: z.iso.datetime().optional() });
