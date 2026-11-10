import "server-only";
import type { Chat, ChatSummary, StoredAnswer } from "@/schemas/chat";
import type { User } from "@/schemas/user";
import { findChatForUser, insertChat, listChatsForUser, renameChat, softDeleteChat, touchChat } from "@/server/repositories/chats";
import { listChatTurns } from "@/server/repositories/conversations";

/**
 * Saved Ask chats (SPEC decisions log, 2026-11-10): one per conversation,
 * private to its owner and kept until they delete it.
 */

/** Recent chats shows this many at a time, with "Show older" for the rest. */
export const RECENT_CHATS_PAGE = 50;
const TITLE_MAX = 80;

/** A chat's name: its first question, cut at a word so it fits one row. */
export function chatTitle(question: string): string {
  const text = question.trim().replace(/\s+/g, " ");
  if (text.length <= TITLE_MAX) return text;
  const cut = text.slice(0, TITLE_MAX - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > TITLE_MAX * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * The chat a question belongs to: the asker's own chat when they name one,
 * otherwise a new one titled with the question. Someone else's id, or a
 * deleted chat, quietly gets a new chat, so a link never reveals another's.
 */
export async function startOrContinueChat(user: User, question: string, chatId?: string): Promise<{ chat: Chat; created: boolean }> {
  if (chatId) {
    const chat = await findChatForUser(chatId, user.id);
    if (chat) return { chat, created: false };
  }
  return { chat: await insertChat({ userId: user.id, title: chatTitle(question), at: new Date() }), created: true };
}

/** Moves the chat to the top of Recent chats once a turn is in. */
export async function noteChatTurn(user: User, chatId: string): Promise<void> {
  await touchChat(chatId, user.id, new Date());
}

export async function listRecentChats(user: User, before?: Date): Promise<{ chats: ChatSummary[]; more: boolean }> {
  const page = await listChatsForUser(user.id, { before, limit: RECENT_CHATS_PAGE + 1 });
  return {
    chats: page.slice(0, RECENT_CHATS_PAGE).map(({ id, title, last_turn_at }) => ({ id, title, last_turn_at })),
    more: page.length > RECENT_CHATS_PAGE,
  };
}

export async function renameOwnChat(user: User, id: string, title: string): Promise<Chat | null> {
  return renameChat(id, user.id, title);
}

export async function deleteOwnChat(user: User, id: string): Promise<boolean> {
  return softDeleteChat(id, user.id);
}

/** A turn as it was saved: enough to show it again exactly, feedback included. */
export interface SavedTurn {
  turnId: string;
  question: string;
  answer: StoredAnswer;
  preview: boolean;
  /** When it was asked (epoch ms). */
  askedAt: number;
}

/**
 * A saved chat and its turns, for its owner only; null for anyone else, or
 * once it's deleted. Turns without a stored answer (asked before answers
 * were kept, or ones that failed) are left out.
 */
export async function loadChat(user: User, chatId: string): Promise<{ chat: Chat; turns: SavedTurn[] } | null> {
  const chat = await findChatForUser(chatId, user.id);
  if (!chat) return null;
  const turns = (await listChatTurns(chat.id, user.id)).flatMap((turn) =>
    turn.answer ? [{ turnId: turn.turn_id, question: turn.question, answer: turn.answer, preview: turn.preview, askedAt: turn.created_at.getTime() }] : [],
  );
  return { chat, turns };
}
