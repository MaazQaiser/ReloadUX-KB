import "server-only";
import { and, desc, eq, isNull, lt } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { chats } from "@/server/db/schema";
import { chatSchema, chatTitleSchema, type Chat } from "@/schemas/chat";
import { idSchema } from "@/schemas/common";
import { fromRow, newId } from "./rows";

/**
 * Saved Ask chats. Every query is scoped to its owner and leaves deleted
 * chats out, so one person's chat can never be read, renamed or deleted by
 * another, whatever id they send.
 */

const LIVE = isNull(chats.deleted_at);
const ownedBy = (id: string, userId: string) => and(eq(chats.id, id), eq(chats.user_id, userId), LIVE);

function toChat(row: typeof chats.$inferSelect): Chat {
  return fromRow(chatSchema, "chats", row);
}

export async function insertChat({ userId, title, at }: { userId: string; title: string; at: Date }): Promise<Chat> {
  const owner = idSchema.parse(userId);
  const [saved] = await (await getDb())
    .insert(chats)
    .values({ id: newId(), user_id: owner, title: chatTitleSchema.parse(title), created_at: at, last_turn_at: at, updated_by: owner, updated_at: at })
    .returning();
  if (!saved) throw new Error("chat insert returned no row");
  return toChat(saved);
}

export async function findChatForUser(id: string, userId: string): Promise<Chat | null> {
  const [row] = await (await getDb()).select().from(chats).where(ownedBy(id, userId)).limit(1);
  return row ? toChat(row) : null;
}

/** Newest first by last use; `before` continues a list from the last chat shown. */
export async function listChatsForUser(userId: string, { before, limit }: { before?: Date; limit: number }): Promise<Chat[]> {
  const rows = await (await getDb())
    .select()
    .from(chats)
    .where(and(eq(chats.user_id, userId), LIVE, before ? lt(chats.last_turn_at, before) : undefined))
    .orderBy(desc(chats.last_turn_at), desc(chats.id))
    .limit(limit);
  return rows.map(toChat);
}

export async function renameChat(id: string, userId: string, title: string): Promise<Chat | null> {
  const [saved] = await (await getDb())
    .update(chats)
    .set({ title: chatTitleSchema.parse(title), updated_by: idSchema.parse(userId), updated_at: new Date() })
    .where(ownedBy(id, userId))
    .returning();
  return saved ? toChat(saved) : null;
}

/** Soft delete (CLAUDE.md): the row stays, hidden everywhere. False when it wasn't theirs or was already gone. */
export async function softDeleteChat(id: string, userId: string): Promise<boolean> {
  const now = new Date();
  const saved = await (await getDb())
    .update(chats)
    .set({ deleted_at: now, updated_by: idSchema.parse(userId), updated_at: now })
    .where(ownedBy(id, userId))
    .returning({ id: chats.id });
  return saved.length > 0;
}

/** Moves a chat to the top of Recent chats after a new turn. */
export async function touchChat(id: string, userId: string, at: Date): Promise<void> {
  await (await getDb()).update(chats).set({ last_turn_at: at, updated_by: idSchema.parse(userId), updated_at: at }).where(ownedBy(id, userId));
}
