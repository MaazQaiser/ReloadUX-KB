import { z } from "zod";
import { actorSchema, idSchema } from "./common";

export const IMPORT_ITEM_STATUSES = ["pending", "imported", "failed", "skipped"] as const;
export const importItemStatusSchema = z.enum(IMPORT_ITEM_STATUSES);
export type ImportItemStatus = z.infer<typeof importItemStatusSchema>;

/** What an editor needs to check in a draft: where fields came from and what didn't fit. */
export const importNotesSchema = z.object({
  /** Notion values with no matching tag, by list ("industry", "flows", ...). */
  unmatched: z.array(z.object({ field: z.string().max(60), value: z.string().max(200) })).default([]),
  conflicts: z.array(z.string().max(500)).default([]),
  /** Which Notion column or page section each field came from. */
  sources: z.array(z.object({ field: z.string().max(60), source: z.string().max(200) })).default([]),
  /** Things the import did on its own that a person should confirm. */
  warnings: z.array(z.string().max(500)).default([]),
  model: z.string().max(100).optional(),
  promptVersion: z.string().max(40).optional(),
});
export type ImportNotes = z.infer<typeof importNotesSchema>;

export const importItemSchema = z.object({
  id: idSchema,
  notion_page_id: z.string().min(1).max(100),
  notion_url: z.url({ protocol: /^https$/ }),
  title: z.string().max(500),
  properties: z.record(z.string(), z.unknown()),
  content_markdown: z.string(),
  content_truncated: z.boolean(),
  notion_last_edited_at: z.date(),
  status: importItemStatusSchema,
  reason: z.string().max(1000).optional(),
  notes: importNotesSchema.optional(),
  project_id: idSchema.optional(),
  created_at: z.date(),
  updated_at: z.date(),
  updated_by: actorSchema,
});
export type ImportItem = z.infer<typeof importItemSchema>;
