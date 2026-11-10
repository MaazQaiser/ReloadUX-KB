import "server-only";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { notionConnections } from "@/server/db/schema";
import { idSchema } from "@/schemas/common";
import { notionConnectionSchema, type NotionConnection } from "@/schemas/notion";
import { fromRow, newId, omit } from "./rows";

const saveSchema = z.object({
  workspace_id: z.uuid(),
  workspace_name: z.string().max(200).nullish(),
  workspace_icon: z.string().max(2000).nullish(),
  bot_id: z.uuid(),
  // Already sealed by secret-box; checked for the format so a raw token can't slip in.
  access_token_encrypted: z.string().startsWith("v1."),
  refresh_token_encrypted: z.string().startsWith("v1.").nullish(),
  connected_by: idSchema,
});

function toConnection(row: typeof notionConnections.$inferSelect): NotionConnection {
  const visible = omit(row, "access_token_encrypted", "refresh_token_encrypted", "deleted_at");
  return fromRow(notionConnectionSchema, "notion_connections", visible);
}

/**
 * Stores a newly approved connection. Reconnecting a workspace, even after a
 * disconnect, replaces its tokens in the same row rather than adding another.
 */
export async function saveNotionConnection(input: z.input<typeof saveSchema>): Promise<NotionConnection> {
  const data = saveSchema.parse(input);
  const now = new Date();
  const values = {
    ...data,
    workspace_name: data.workspace_name ?? null,
    workspace_icon: data.workspace_icon ?? null,
    refresh_token_encrypted: data.refresh_token_encrypted ?? null,
    deleted_at: null,
    updated_by: data.connected_by,
    updated_at: now,
  };
  const [saved] = await (await getDb())
    .insert(notionConnections)
    .values({ id: newId(), ...values, created_at: now })
    .onConflictDoUpdate({ target: notionConnections.workspace_id, set: values })
    .returning();
  // Safe: an upsert always returns its row.
  return toConnection(saved!);
}

export async function listActiveNotionConnections(): Promise<NotionConnection[]> {
  const rows = await (await getDb())
    .select()
    .from(notionConnections)
    .where(isNull(notionConnections.deleted_at))
    .orderBy(asc(notionConnections.created_at));
  return rows.map(toConnection);
}

/** The sealed access token of an active connection, for revoking it; never sent to the client. */
export async function findActiveNotionAccessToken(id: string): Promise<string | null> {
  const [row] = await (await getDb())
    .select({ token: notionConnections.access_token_encrypted })
    .from(notionConnections)
    .where(and(eq(notionConnections.id, idSchema.parse(id)), isNull(notionConnections.deleted_at)))
    .limit(1);
  return row?.token ?? null;
}

/** The sealed access token of the oldest active connection, for the import; null when nothing is connected. */
export async function findFirstActiveNotionAccessToken(): Promise<string | null> {
  const [row] = await (await getDb())
    .select({ token: notionConnections.access_token_encrypted })
    .from(notionConnections)
    .where(isNull(notionConnections.deleted_at))
    .orderBy(asc(notionConnections.created_at))
    .limit(1);
  return row?.token ?? null;
}

/** Soft-deletes the connection and erases its tokens. Returns false if it wasn't active. */
export async function disconnectNotionConnection(id: string, actor: string): Promise<boolean> {
  const now = new Date();
  const updated = await (await getDb())
    .update(notionConnections)
    .set({ deleted_at: now, access_token_encrypted: null, refresh_token_encrypted: null, updated_by: idSchema.parse(actor), updated_at: now })
    .where(and(eq(notionConnections.id, idSchema.parse(id)), isNull(notionConnections.deleted_at)))
    .returning({ id: notionConnections.id });
  return updated.length > 0;
}
