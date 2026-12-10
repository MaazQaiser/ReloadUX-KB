import "server-only";
import { and, asc, count, desc, eq, gt, gte, isNotNull, sql } from "drizzle-orm";
import { CACHE_TOOL } from "@/lib/constants";
import { normalizeQuestion } from "@/lib/normalize-question";
import { getDb } from "@/server/db/client";
import { conversations } from "@/server/db/schema";
import type { FeedbackReason } from "@/schemas/answer";
import { storedAnswerSchema, type StoredAnswer } from "@/schemas/chat";
import { conversationSchema, type Conversation, type NewConversation } from "@/schemas/conversation";
import { fromRow, newId } from "./rows";

function toConversation(row: typeof conversations.$inferSelect): Conversation {
  const feedback = row.feedback && { ...row.feedback, at: new Date(row.feedback.at) };
  // A null verdict is a value (the turn had no answer), not an empty column.
  return fromRow(conversationSchema, "conversations", { ...row, feedback }, ["verdict"]);
}

export async function insertConversation(turn: NewConversation): Promise<void> {
  const fields = conversationSchema.omit({ id: true, feedback: true }).parse(turn);
  await (await getDb()).insert(conversations).values({ id: newId(), ...fields });
}

const normalizedQuestion = sql`regexp_replace(lower(trim(${conversations.question})), '\\s+', ' ', 'g')`;

/**
 * The last saved answer for this exact question (any chat), as first written:
 * replays are skipped so an answer's age is its real age. Thumbs-up turns are
 * preferred. Nothing is returned once the asker marked that answer, or any
 * later turn of the same question, as wrong. Preview answers are left out
 * when the agent is answering, so a rule-based reply from an outage doesn't
 * outlive it.
 */
export async function findCachedAnswer(
  userId: string,
  question: string,
  { includePreview }: { includePreview: boolean },
): Promise<{ answer: StoredAnswer; preview: boolean; createdAt: Date } | null> {
  const needle = normalizeQuestion(question);
  const sameQuestion = and(eq(conversations.user_id, userId), sql`${normalizedQuestion} = ${needle}`);
  const [down] = await (await getDb())
    .select({ at: sql<Date | null>`max(${conversations.created_at})`.mapWith((value) => (value ? new Date(value) : null)) })
    .from(conversations)
    .where(and(sameQuestion, sql`${conversations.feedback}->>'rating' = 'down'`));
  const [row] = await (await getDb())
    .select({ answer: conversations.answer, preview: conversations.preview, createdAt: conversations.created_at })
    .from(conversations)
    .where(
      and(
        sameQuestion,
        isNotNull(conversations.answer),
        sql`not (${CACHE_TOOL} = any(${conversations.tools_called}))`,
        includePreview ? undefined : eq(conversations.preview, false),
        down?.at ? gt(conversations.created_at, down.at) : undefined,
      ),
    )
    .orderBy(
      sql`case when ${conversations.feedback}->>'rating' = 'up' then 0 else 1 end`,
      desc(conversations.created_at),
    )
    .limit(1);
  if (!row?.answer) return null;
  const parsed = storedAnswerSchema.safeParse(row.answer);
  return parsed.success ? { answer: parsed.data, preview: row.preview, createdAt: row.createdAt } : null;
}

/**
 * How many questions someone has asked since a moment, and when the oldest of
 * them was; every turn is logged, so this counts across all server instances.
 */
export async function countTurnsSince(userId: string, since: Date): Promise<{ count: number; oldest: Date | null }> {
  const [row] = await (await getDb())
    .select({ count: count(), oldest: sql<Date | null>`min(${conversations.created_at})` })
    .from(conversations)
    .where(and(eq(conversations.user_id, userId), gte(conversations.created_at, since)));
  return { count: row?.count ?? 0, oldest: row?.oldest ? new Date(row.oldest) : null };
}

/** A saved chat's turns, oldest first. Scoped to the owner too, so a chat id alone never reads anyone else's turns. */
export async function listChatTurns(chatId: string, userId: string): Promise<Conversation[]> {
  const rows = await (await getDb())
    .select()
    .from(conversations)
    .where(and(eq(conversations.chat_id, chatId), eq(conversations.user_id, userId)))
    .orderBy(asc(conversations.created_at));
  return rows.map(toConversation);
}

/** Stores a rating on the asker's own turn; null if the turn isn't theirs or doesn't exist. */
export async function setConversationFeedback(
  turnId: string,
  userId: string,
  feedback: { rating: "up" | "down"; reason?: FeedbackReason; note?: string },
): Promise<Conversation | null> {
  const [saved] = await (await getDb())
    .update(conversations)
    .set({ feedback: { ...feedback, at: new Date().toISOString() } })
    .where(and(eq(conversations.turn_id, turnId), eq(conversations.user_id, userId)))
    .returning();
  return saved ? toConversation(saved) : null;
}

export interface AskStats {
  /** Questions per ISO week start (UTC Monday), oldest first. */
  weekly: { week: Date; count: number }[];
  totalQuestions: number;
  ratedAnswers: number;
  thumbsUp: number;
}

/** Counts for the analytics panel over the last `weeks` weeks. Ratings of preview answers are left out. */
export async function getAskStats(weeks: number, now = new Date()): Promise<AskStats> {
  const db = await getDb();
  const since = gte(conversations.created_at, new Date(now.getTime() - weeks * 7 * 24 * 60 * 60 * 1000));
  // date_trunc('week') starts weeks on Monday.
  const week = sql`date_trunc('week', ${conversations.created_at} at time zone 'UTC') at time zone 'UTC'`.mapWith(conversations.created_at);
  const [weekly, [totals]] = await Promise.all([
    db.select({ week, count: count() }).from(conversations).where(since).groupBy(week).orderBy(week),
    db
      .select({
        total: count(),
        rated: count(sql`case when not ${conversations.preview} and ${conversations.feedback} is not null then 1 end`),
        up: count(sql`case when not ${conversations.preview} and ${conversations.feedback}->>'rating' = 'up' then 1 end`),
      })
      .from(conversations)
      .where(since),
  ]);
  return {
    weekly,
    totalQuestions: totals?.total ?? 0,
    ratedAnswers: totals?.rated ?? 0,
    thumbsUp: totals?.up ?? 0,
  };
}
