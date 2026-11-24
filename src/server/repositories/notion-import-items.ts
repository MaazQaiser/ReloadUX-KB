import "server-only";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { notionImportItems } from "@/server/db/schema";
import { actorSchema, idSchema, type Actor } from "@/schemas/common";
import { importItemSchema, importItemStatusSchema, importNotesSchema, type ImportItem } from "@/schemas/notion-import";
import { fromRow, newId } from "./rows";

function toItem(row: typeof notionImportItems.$inferSelect): ImportItem {
  return fromRow(importItemSchema, "notion_import_items", row);
}

const stagedSchema = importItemSchema.pick({
  notion_page_id: true,
  notion_url: true,
  title: true,
  properties: true,
  content_markdown: true,
  content_truncated: true,
  notion_last_edited_at: true,
});

export async function findImportItemByPageId(notionPageId: string): Promise<ImportItem | null> {
  const [row] = await (await getDb()).select().from(notionImportItems).where(eq(notionImportItems.notion_page_id, notionPageId)).limit(1);
  return row ? toItem(row) : null;
}

/**
 * Stores the page as Notion has it now and marks it pending. A page seen
 * before keeps its row (and its link to the project it became).
 */
export async function stageImportItem(input: z.input<typeof stagedSchema>, actor: Actor): Promise<ImportItem> {
  const data = stagedSchema.parse(input);
  const now = new Date();
  const values = { ...data, status: "pending", reason: null, updated_by: actorSchema.parse(actor), updated_at: now };
  const [saved] = await (await getDb())
    .insert(notionImportItems)
    .values({ id: newId(), ...values, created_at: now })
    .onConflictDoUpdate({ target: notionImportItems.notion_page_id, set: values })
    .returning();
  // Safe: an upsert always returns its row.
  return toItem(saved!);
}

const resultSchema = z.object({
  status: importItemStatusSchema,
  reason: z.string().max(1000).nullable(),
  notes: importNotesSchema.nullable(),
  project_id: idSchema.nullable(),
});

/** Records what the import made of a staged page. */
export async function recordImportResult(id: string, input: z.input<typeof resultSchema>, actor: Actor): Promise<void> {
  const data = resultSchema.parse(input);
  await (await getDb())
    .update(notionImportItems)
    .set({ ...data, updated_by: actorSchema.parse(actor), updated_at: new Date() })
    .where(eq(notionImportItems.id, idSchema.parse(id)));
}

/** Import notes for drafts on the review screen, keyed by project id. */
export async function listImportItemsByProjectIds(projectIds: readonly string[]): Promise<ImportItem[]> {
  if (projectIds.length === 0) return [];
  const rows = await (await getDb())
    .select()
    .from(notionImportItems)
    .where(inArray(notionImportItems.project_id, projectIds.map((id) => idSchema.parse(id))));
  return rows.map(toItem);
}

/** Pages that became a project, for backfills that read columns the first import skipped. */
export async function listImportedItems(): Promise<ImportItem[]> {
  const rows = await (await getDb()).select().from(notionImportItems).where(eq(notionImportItems.status, "imported"));
  return rows.map(toItem);
}
