import "server-only";
import { and, desc, eq, lt } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { sheetImportRuns } from "@/server/db/schema";
import { actorSchema, idSchema } from "@/schemas/common";
import { runProgressSchema, sheetImportRunSchema, syncSummarySchema, type RunProgress, type SheetImportRun, type SyncSummary } from "@/schemas/sheet-sync";
import { fromRow, newId } from "./rows";

function toRun(row: typeof sheetImportRuns.$inferSelect): SheetImportRun {
  return fromRow(sheetImportRunSchema, "sheet_import_runs", row);
}

/**
 * Starts a run, or returns null when another is still running. A run that has
 * been "running" longer than `staleAfterMs` is taken to have died (the server
 * restarted mid-import) and is closed as failed, so it can't block forever.
 */
export async function startSheetImportRun(
  input: { spreadsheetId?: string; actor: string },
  { now = new Date(), staleAfterMs }: { now?: Date; staleAfterMs: number },
): Promise<SheetImportRun | null> {
  const db = await getDb();
  await db
    .update(sheetImportRuns)
    .set({ status: "failed", finished_at: now, error: "Stopped without finishing (the server was likely restarted)." })
    .where(and(eq(sheetImportRuns.status, "running"), lt(sheetImportRuns.started_at, new Date(now.getTime() - staleAfterMs))));

  // The partial unique index on status = 'running' makes this the lock: a second insert conflicts and returns nothing.
  const [row] = await db
    .insert(sheetImportRuns)
    .values({
      id: newId(),
      spreadsheet_id: input.spreadsheetId ?? null,
      started_by: actorSchema.parse(input.actor),
      started_at: now,
      status: "running",
    })
    .onConflictDoNothing()
    .returning();
  return row ? toRun(row) : null;
}

export async function finishSheetImportRun(
  id: string,
  outcome: { status: "succeeded"; summary: SyncSummary } | { status: "failed"; error: string },
  now = new Date(),
): Promise<void> {
  await (await getDb())
    .update(sheetImportRuns)
    .set(
      outcome.status === "succeeded"
        ? { status: "succeeded", summary: syncSummarySchema.parse(outcome.summary), finished_at: now }
        : { status: "failed", error: outcome.error.slice(0, 1000), finished_at: now },
    )
    .where(and(eq(sheetImportRuns.id, idSchema.parse(id)), eq(sheetImportRuns.status, "running")));
}

/** Records how far a running import has got; ignored once the run has finished. */
export async function updateSheetImportProgress(id: string, progress: RunProgress): Promise<void> {
  await (await getDb())
    .update(sheetImportRuns)
    .set({ progress: runProgressSchema.parse(progress) })
    .where(and(eq(sheetImportRuns.id, idSchema.parse(id)), eq(sheetImportRuns.status, "running")));
}

/** The most recent run, finished or not, for Settings. */
export async function findLatestSheetImportRun(): Promise<SheetImportRun | null> {
  const [row] = await (await getDb()).select().from(sheetImportRuns).orderBy(desc(sheetImportRuns.started_at)).limit(1);
  return row ? toRun(row) : null;
}
