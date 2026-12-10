import "server-only";
import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { googleConnections } from "@/server/db/schema";
import { actorSchema, idSchema } from "@/schemas/common";
import { googleConnectionSchema, spreadsheetIdSchema, type GoogleConnection } from "@/schemas/google";
import { fromRow, newId, omit } from "./rows";

// Already sealed by secret-box; checked for the format so a raw token can't slip in.
const sealedSchema = z.string().startsWith("v1.");

const saveSchema = z.object({
  google_account_id: googleConnectionSchema.shape.google_account_id,
  email: googleConnectionSchema.shape.email,
  scope: z.string().min(1).max(2000),
  access_token_encrypted: sealedSchema,
  access_token_expires_at: z.date(),
  refresh_token_encrypted: sealedSchema,
  connected_by: idSchema,
});

/** What the import needs to call Google: the sealed tokens and when the access token runs out. */
export interface SealedGoogleTokens {
  id: string;
  accessToken: string | null;
  expiresAt: Date | null;
  refreshToken: string;
}

function toConnection(row: typeof googleConnections.$inferSelect): GoogleConnection {
  const visible = omit(row, "access_token_encrypted", "access_token_expires_at", "refresh_token_encrypted", "deleted_at");
  return fromRow(googleConnectionSchema, "google_connections", visible);
}

/**
 * Stores a newly approved connection. Reconnecting an account, even after a
 * disconnect, replaces its tokens in the same row rather than adding another.
 */
export async function saveGoogleConnection(input: z.input<typeof saveSchema>): Promise<GoogleConnection> {
  const data = saveSchema.parse(input);
  const now = new Date();
  const values = { ...data, connected_at: now, deleted_at: null, updated_by: data.connected_by, updated_at: now };
  const [saved] = await (await getDb())
    .insert(googleConnections)
    .values({ id: newId(), ...values, created_at: now })
    .onConflictDoUpdate({ target: googleConnections.google_account_id, set: values })
    .returning();
  // Safe: an upsert always returns its row.
  return toConnection(saved!);
}

export async function listActiveGoogleConnections(): Promise<GoogleConnection[]> {
  const rows = await (await getDb())
    .select()
    .from(googleConnections)
    .where(isNull(googleConnections.deleted_at))
    .orderBy(asc(googleConnections.created_at));
  return rows.map(toConnection);
}

/** The sealed refresh token of an active connection, for revoking it; never sent to the client. */
export async function findActiveGoogleRefreshToken(id: string): Promise<string | null> {
  const [row] = await (await getDb())
    .select({ token: googleConnections.refresh_token_encrypted })
    .from(googleConnections)
    .where(and(eq(googleConnections.id, idSchema.parse(id)), isNull(googleConnections.deleted_at)))
    .limit(1);
  return row?.token ?? null;
}

/**
 * The sealed tokens of an active connection: the given one, or the oldest
 * when none is named (the import's default). Null when there is no such connection.
 */
export async function findActiveGoogleTokens(connectionId?: string): Promise<SealedGoogleTokens | null> {
  const active = isNull(googleConnections.deleted_at);
  const [row] = await (await getDb())
    .select({
      id: googleConnections.id,
      accessToken: googleConnections.access_token_encrypted,
      expiresAt: googleConnections.access_token_expires_at,
      refreshToken: googleConnections.refresh_token_encrypted,
    })
    .from(googleConnections)
    .where(connectionId === undefined ? active : and(active, eq(googleConnections.id, idSchema.parse(connectionId))))
    .orderBy(asc(googleConnections.created_at))
    .limit(1);
  if (!row?.refreshToken) return null;
  return { ...row, refreshToken: row.refreshToken };
}

/** Keeps a refreshed access token, so the next run within the hour doesn't refresh again. */
export async function updateGoogleAccessToken(id: string, sealed: string, expiresAt: Date, actor: string): Promise<void> {
  await (await getDb())
    .update(googleConnections)
    .set({ access_token_encrypted: sealedSchema.parse(sealed), access_token_expires_at: expiresAt, updated_by: actorSchema.parse(actor), updated_at: new Date() })
    .where(and(eq(googleConnections.id, idSchema.parse(id)), isNull(googleConnections.deleted_at)));
}

/** Soft-deletes the connection and erases its tokens. Returns false if it wasn't active. */
export async function disconnectGoogleConnection(id: string, actor: string): Promise<boolean> {
  const now = new Date();
  const updated = await (await getDb())
    .update(googleConnections)
    .set({
      deleted_at: now,
      access_token_encrypted: null,
      access_token_expires_at: null,
      refresh_token_encrypted: null,
      // The sheet was chosen for this account's access; a reconnect may not have it.
      spreadsheet_id: null,
      spreadsheet_title: null,
      updated_by: actorSchema.parse(actor),
      updated_at: now,
    })
    .where(and(eq(googleConnections.id, idSchema.parse(id)), isNull(googleConnections.deleted_at)))
    .returning({ id: googleConnections.id });
  return updated.length > 0;
}

const spreadsheetChoiceSchema = z.object({ spreadsheet_id: spreadsheetIdSchema, spreadsheet_title: z.string().trim().min(1).max(500) }).nullable();

/** Saves (or, with null, clears) the portfolio sheet of an active connection. Null when the connection isn't active. */
export async function setGoogleSpreadsheet(
  id: string,
  choice: z.input<typeof spreadsheetChoiceSchema>,
  actor: string,
): Promise<GoogleConnection | null> {
  const data = spreadsheetChoiceSchema.parse(choice);
  const [row] = await (await getDb())
    .update(googleConnections)
    .set({
      spreadsheet_id: data?.spreadsheet_id ?? null,
      spreadsheet_title: data?.spreadsheet_title ?? null,
      updated_by: actorSchema.parse(actor),
      updated_at: new Date(),
    })
    .where(and(eq(googleConnections.id, idSchema.parse(id)), isNull(googleConnections.deleted_at)))
    .returning();
  return row ? toConnection(row) : null;
}

/** The oldest active connection that has a sheet saved, for the import's default; null when none has. */
export async function findSavedGoogleSpreadsheet(): Promise<{ connectionId: string; spreadsheetId: string } | null> {
  const [row] = await (await getDb())
    .select({ connectionId: googleConnections.id, spreadsheetId: googleConnections.spreadsheet_id })
    .from(googleConnections)
    .where(and(isNull(googleConnections.deleted_at), isNotNull(googleConnections.spreadsheet_id)))
    .orderBy(asc(googleConnections.created_at))
    .limit(1);
  return row?.spreadsheetId ? { connectionId: row.connectionId, spreadsheetId: row.spreadsheetId } : null;
}
