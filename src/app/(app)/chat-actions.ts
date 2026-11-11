"use server";

import { chatIdInputSchema, listChatsInputSchema, renameChatInputSchema } from "@/schemas/chat";
import { requireRole } from "@/server/auth";
import { deleteOwnChat, listRecentChats, renameOwnChat } from "@/server/services/chats";

/** One row of Recent chats, as the panel draws it. */
export interface RecentChat {
  id: string;
  title: string;
  /** When it was last asked in (ISO). */
  lastTurnAt: string;
}

export type RecentChatsResult = { ok: true; chats: RecentChat[]; more: boolean } | { ok: false; message: string };
export type ChatActionResult = { ok: true; title?: string } | { ok: false; message: string };

/** The signed-in person's own chats, newest first; `before` continues from the last one shown. */
export async function listRecentChatsAction(raw: unknown): Promise<RecentChatsResult> {
  const user = await requireRole("viewer");
  const input = listChatsInputSchema.safeParse(raw ?? {});
  if (!input.success) return { ok: false, message: "That list couldn't be read. Try again." };

  const { chats, more } = await listRecentChats(user, input.data.before ? new Date(input.data.before) : undefined);
  return { ok: true, more, chats: chats.map((chat) => ({ id: chat.id, title: chat.title, lastTurnAt: chat.last_turn_at.toISOString() })) };
}

export async function renameChatAction(raw: unknown): Promise<ChatActionResult> {
  const user = await requireRole("viewer");
  const input = renameChatInputSchema.safeParse(raw);
  if (!input.success) return { ok: false, message: input.error.issues[0]?.message ?? "That name couldn't be saved." };

  const saved = await renameOwnChat(user, input.data.id, input.data.title);
  return saved ? { ok: true, title: saved.title } : { ok: false, message: "That chat isn't available any more." };
}

/** Soft delete: the chat leaves the list. The panel asks first. */
export async function deleteChatAction(raw: unknown): Promise<ChatActionResult> {
  const user = await requireRole("viewer");
  const input = chatIdInputSchema.safeParse(raw);
  if (!input.success) return { ok: false, message: "That chat couldn't be found." };

  return (await deleteOwnChat(user, input.data.id)) ? { ok: true } : { ok: false, message: "That chat isn't available any more." };
}
