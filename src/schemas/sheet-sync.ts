import { z } from "zod";
import { actorSchema, idSchema } from "./common";

/** A decision for a sheet row whose name didn't match: an existing project's slug, "new" or "skip". */
export const matchChoiceSchema = z.union([
  z.literal("new"),
  z.literal("skip"),
  z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a project slug, new or skip").max(200),
]);
export type MatchChoice = z.infer<typeof matchChoiceSchema>;

/** Decisions from the Settings form; an empty choice means "undecided" and removes a saved one. */
export const decisionsInputSchema = z
  .array(z.object({ name: z.string().trim().min(1).max(500), choice: z.union([z.literal(""), matchChoiceSchema]) }))
  .max(1000);
export type DecisionsInput = z.infer<typeof decisionsInputSchema>;

/** How a run of the import ended, in numbers, for Settings and the runs table. */
export const syncSummarySchema = z.object({
  rows: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  created: z.number().int().nonnegative(),
  unchanged: z.number().int().nonnegative(),
  needsDecision: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  failed: z.array(z.object({ name: z.string(), reason: z.string() })),
});
export type SyncSummary = z.infer<typeof syncSummarySchema>;

export const runProgressSchema = z.object({
  done: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  label: z.string().max(500),
});
export type RunProgress = z.infer<typeof runProgressSchema>;

export const SHEET_RUN_STATUSES = ["running", "succeeded", "failed"] as const;

export const sheetImportRunSchema = z.object({
  id: idSchema,
  spreadsheet_id: z.string().optional(),
  started_by: actorSchema,
  started_at: z.date(),
  finished_at: z.date().optional(),
  status: z.enum(SHEET_RUN_STATUSES),
  summary: syncSummarySchema.optional(),
  error: z.string().optional(),
  progress: runProgressSchema.optional(),
});
export type SheetImportRun = z.infer<typeof sheetImportRunSchema>;

/** What Preview shows before anything is written. */
export interface SyncPreview {
  title?: string;
  summary: SyncSummary;
  wouldUpdate: { name: string; slug: string; fields: string[] }[];
  wouldCreate: string[];
  /** Rows still waiting for a decision, with the projects whose names come closest. */
  unsure: { name: string; row: number; candidates: { slug: string; name: string }[] }[];
  /** Decisions already saved, so they can be changed. */
  decided: { name: string; choice: MatchChoice }[];
  /** Every project, for picking a match the suggestions missed. */
  projects: { slug: string; name: string }[];
}

/** The import's progress as the Settings panel reads it, one NDJSON line each. */
export const syncEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("status"), label: z.string() }),
  z.object({ type: z.literal("progress"), done: z.number().int().nonnegative(), total: z.number().int().nonnegative(), name: z.string() }),
  z.object({ type: z.literal("done"), summary: syncSummarySchema }),
  // code "already_running" lets the panel follow the import that is going instead.
  z.object({ type: z.literal("error"), message: z.string(), code: z.literal("already_running").optional() }),
]);
export type SyncEvent = z.infer<typeof syncEventSchema>;

/** What GET /api/google/import answers: the latest run, so a tab can follow one it didn't start. */
export const runStatusResponseSchema = z.object({
  run: z
    .object({
      status: z.enum(SHEET_RUN_STATUSES),
      progress: runProgressSchema.optional(),
      summary: syncSummarySchema.optional(),
      error: z.string().optional(),
    })
    .nullable(),
});
export type RunStatusResponse = z.infer<typeof runStatusResponseSchema>;
