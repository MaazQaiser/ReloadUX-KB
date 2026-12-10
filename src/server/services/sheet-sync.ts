import "server-only";
import { SHEET_SYNC } from "@/lib/constants";
import { eventsOf } from "@/lib/event-channel";
import { err, ok, type Result } from "@/lib/result";
import { decisionsInputSchema, type RunProgress, type RunStatusResponse, type SheetImportRun, type SyncEvent, type SyncPreview, type SyncSummary } from "@/schemas/sheet-sync";
import { logger } from "@/server/logger";
import { listAllVisibleProjects, listDraftProjects } from "@/server/repositories/projects";
import { finishSheetImportRun, findLatestSheetImportRun, startSheetImportRun, updateSheetImportProgress } from "@/server/repositories/sheet-import-runs";
import { listSheetMatchDecisions, saveSheetMatchDecisions } from "@/server/repositories/sheet-match-decisions";
import type { MatchDecisions } from "@/server/sheets/matching";
import { SHEET_TABS } from "@/server/sheets/sheet-project";
import { openPortfolioSpreadsheet, type GoogleSheetSourceError } from "./google-sheet-source";
import { runSheetImport, type SheetImportOptions, type SheetImportReport } from "./sheet-import";

/** How to reach Google and Claude; tests pass fakes, the app passes nothing. */
export type SyncOptions = NonNullable<Parameters<typeof openPortfolioSpreadsheet>[1]> &
  Pick<SheetImportOptions, "claude"> & {
    /** Called once the import has stopped writing, finished or failed, even if nobody is reading the stream. */
    onWritesDone?: () => void;
  };

const log = logger.child({ module: "sheet-sync" });

export type SyncError = GoogleSheetSourceError | "missing_tab" | "already_running";

/** What an admin in Settings reads when a preview or an import can't go ahead. */
export const SYNC_ERROR_MESSAGES: Record<SyncError, string> = {
  not_configured: "Google Sheets isn't set up on the server.",
  not_connected: "Connect a Google account first.",
  reconnect_needed: "Google no longer accepts the connected account's access. Disconnect and connect it again.",
  no_spreadsheet: "Save the portfolio sheet first.",
  not_found: "The saved sheet no longer exists. Save it again.",
  no_access: "The connected account can't open the saved sheet any more. Share it with that account again.",
  missing_tab: `The sheet has no “${SHEET_TABS.portfolio.name}” tab, so there's nothing to import.`,
  already_running: "An import is already running. Wait for it to finish, then try again.",
};

/** The report boiled down to counts, plus what failed and why, for Settings and the runs table. */
export function summarize(report: SheetImportReport): SyncSummary {
  const all = [...report.enriched, ...report.created];
  const count = (...statuses: string[]) => all.filter((item) => statuses.includes(item.status)).length;
  return {
    rows: report.rows,
    updated: report.enriched.filter((item) => item.status === "updated" || item.status === "would_update").length,
    created: report.created.filter((item) => item.status === "created" || item.status === "would_create").length,
    unchanged: report.unchanged.length,
    needsDecision: report.unsure.length,
    skipped: report.skipped.length + count("skipped"),
    failed: all
      .filter((item) => item.status === "failed" || item.status === "needs_claude")
      .map((item) => ({ name: item.name, reason: item.reason ?? "Failed." })),
  };
}

/** Saved decisions in the shape the import reads. */
export async function loadSavedDecisions(): Promise<MatchDecisions> {
  return Object.fromEntries((await listSheetMatchDecisions()).map((decision) => [decision.name, decision.choice]));
}

async function projectNames(): Promise<{ slug: string; name: string }[]> {
  const all = [...(await listAllVisibleProjects()), ...(await listDraftProjects())];
  return all.map((project) => ({ slug: project.slug, name: project.name })).sort((a, b) => a.name.localeCompare(b.name));
}

/** What an import would do now, with nothing written: no Claude calls, no saves. */
export async function previewSheetSync(options: SyncOptions = {}): Promise<Result<SyncPreview, SyncError>> {
  const opened = await openPortfolioSpreadsheet(undefined, options);
  if (!opened.ok) return opened;
  const decided = await listSheetMatchDecisions();
  const report = await runSheetImport({ book: opened.value.book, decisions: Object.fromEntries(decided.map((d) => [d.name, d.choice])), dryRun: true, log });
  if (!report.ok) return report;

  return ok({
    title: opened.value.title?.trim(),
    summary: summarize(report.value),
    wouldUpdate: report.value.enriched
      .filter((item) => item.status === "would_update")
      .map((item) => ({ name: item.name, slug: item.slug, fields: [...new Set(item.changes.map((change) => change.field))] })),
    wouldCreate: report.value.created.filter((item) => item.status === "would_create").map((item) => item.name),
    unsure: report.value.unsure,
    decided,
    projects: await projectNames(),
  });
}

/**
 * Saves the admin's decisions for unmatched sheet rows. A slug must name a
 * project that exists (drafts included); an empty choice forgets a decision.
 */
export async function saveSheetDecisions(
  actor: string,
  raw: unknown,
): Promise<Result<{ saved: number; cleared: number }, "invalid" | "unknown_project">> {
  const input = decisionsInputSchema.safeParse(raw);
  if (!input.success) return err("invalid");

  const known = new Set((await projectNames()).map((project) => project.slug));
  const decisions = input.data.flatMap((entry) => (entry.choice === "" ? [] : [{ name: entry.name, choice: entry.choice }]));
  if (decisions.some((decision) => decision.choice !== "new" && decision.choice !== "skip" && !known.has(decision.choice))) return err("unknown_project");
  const clear = input.data.filter((entry) => entry.choice === "").map((entry) => entry.name);

  await saveSheetMatchDecisions(decisions, clear, actor);
  log.info("sheet decisions saved", { actor, saved: decisions.length, cleared: clear.length });
  return ok({ saved: decisions.length, cleared: clear.length });
}

/** Marks a run as started, or says another one is running. Shared with the CLI so the two never overlap. */
export async function beginSheetRun(actor: string, spreadsheetId?: string): Promise<SheetImportRun | null> {
  return startSheetImportRun({ actor, spreadsheetId }, { staleAfterMs: SHEET_SYNC.staleAfterMs });
}

/**
 * Saves a run's progress for other tabs to follow, at most once per
 * progressWriteMs and one write at a time, so rows finishing quickly don't
 * queue up database writes. A failed write only costs the bar an update.
 */
export function runProgressRecorder(run: SheetImportRun, { minIntervalMs = SHEET_SYNC.progressWriteMs }: { minIntervalMs?: number } = {}) {
  let lastWrite = Number.NEGATIVE_INFINITY;
  let writes: Promise<void> = Promise.resolve();
  return {
    record(progress: RunProgress, { force = false }: { force?: boolean } = {}): void {
      const now = Date.now();
      if (!force && now - lastWrite < minIntervalMs) return;
      lastWrite = now;
      writes = writes
        .then(() => updateSheetImportProgress(run.id, progress))
        .catch((error: unknown) => log.warn("couldn't save import progress", { runId: run.id, error }));
    },
    /** Resolves once every write so far has landed, so none lands after the run is closed. */
    settled: (): Promise<void> => writes,
  };
}

export async function endSheetRun(run: SheetImportRun, outcome: { report: SheetImportReport } | { error: string }): Promise<SyncSummary | null> {
  if ("error" in outcome) {
    await finishSheetImportRun(run.id, { status: "failed", error: outcome.error });
    return null;
  }
  const summary = summarize(outcome.report);
  await finishSheetImportRun(run.id, { status: "succeeded", summary });
  return summary;
}

/**
 * Runs the real import on the saved sheet, streaming progress. From the moment
 * the run starts, everything happens inside the work, so the run is closed
 * (and the import finished) even if the browser goes away at any point.
 * onWritesDone fires exactly once, whichever way this ends.
 */
export async function* streamSheetSync(actor: string, options: SyncOptions = {}): AsyncGenerator<SyncEvent> {
  let handedOff = false;
  try {
    yield { type: "status", label: "Opening the sheet" };
    const opened = await openPortfolioSpreadsheet(undefined, options);
    if (!opened.ok) {
      yield { type: "error", message: SYNC_ERROR_MESSAGES[opened.error] };
      return;
    }
    const run = await beginSheetRun(actor, opened.value.spreadsheetId);
    if (!run) {
      yield { type: "error", message: SYNC_ERROR_MESSAGES.already_running, code: "already_running" };
      return;
    }
    handedOff = true;
    yield* eventsOf<SyncEvent>((emit) => importInto(run, opened.value.book, opened.value.title, actor, options, emit));
  } finally {
    if (!handedOff) options.onWritesDone?.();
  }
}

async function importInto(
  run: SheetImportRun,
  book: SheetImportOptions["book"],
  title: string | undefined,
  actor: string,
  options: SyncOptions,
  emit: (event: SyncEvent) => void,
): Promise<void> {
  const progress = runProgressRecorder(run);
  try {
    log.info("sheet sync started", { actor, runId: run.id });
    const reading = `Reading “${title?.trim() ?? "the sheet"}”`;
    emit({ type: "status", label: reading });
    progress.record({ done: 0, total: 0, label: reading }, { force: true });

    const report = await runSheetImport({
      book,
      decisions: await loadSavedDecisions(),
      dryRun: false,
      log,
      claude: options.claude,
      onProgress: (step) => {
        emit({ type: "progress", ...step });
        progress.record({ done: step.done, total: step.total, label: step.name });
      },
    });
    await progress.settled();
    if (!report.ok) {
      await endSheetRun(run, { error: SYNC_ERROR_MESSAGES.missing_tab });
      emit({ type: "error", message: SYNC_ERROR_MESSAGES.missing_tab });
      return;
    }
    const summary = await endSheetRun(run, { report: report.value });
    log.info("sheet sync finished", { actor, runId: run.id });
    if (summary) emit({ type: "done", summary });
  } catch (error) {
    log.error("sheet sync failed", { actor, runId: run.id, error });
    await progress.settled();
    await endSheetRun(run, { error: "Unexpected error; see the server logs." }).catch((closeError: unknown) =>
      log.error("couldn't close the failed sheet run", { runId: run.id, error: closeError }),
    );
    emit({ type: "error", message: "The import stopped with an unexpected error. Rows saved before it stay saved; run it again to finish." });
  } finally {
    options.onWritesDone?.();
  }
}

/** The latest run's state, for a tab following an import (possibly one it didn't start). */
export async function getSheetRunStatus(): Promise<RunStatusResponse> {
  const run = await findLatestSheetImportRun();
  if (!run) return { run: null };
  return { run: { status: run.status, progress: run.progress, summary: run.summary, error: run.error } };
}

/** The latest run, for "last synced" and to show an import still in progress. */
export async function getSheetSyncStatus(): Promise<{ latestRun: SheetImportRun | null }> {
  return { latestRun: await findLatestSheetImportRun() };
}
