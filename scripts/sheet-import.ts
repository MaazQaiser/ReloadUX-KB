import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod";
import { spreadsheetRefSchema } from "@/schemas/google";
import { closeDb } from "@/server/db/client";
import { logger } from "@/server/logger";
import { matchDecisionsSchema, type MatchDecisions } from "@/server/sheets/matching";
import { loadWorkbook, type SheetBook } from "@/server/sheets/workbook";
import { openPortfolioSpreadsheet, type GoogleSheetSourceError } from "@/server/services/google-sheet-source";
import { runSheetImport, type SheetImportReport } from "@/server/services/sheet-import";
import { beginSheetRun, endSheetRun, loadSavedDecisions, runProgressRecorder } from "@/server/services/sheet-sync";

const ACTOR = "system:sheet-import";
const log = logger.child({ script: "sheet-import" });

/** Read when nothing else is given and no sheet is saved in Settings, as before the Google connection. */
const DEFAULT_FILE = ".data/sheets/portfolio.xlsx";

const argsSchema = z.object({
  file: z.string().trim().min(1).optional(),
  spreadsheet: spreadsheetRefSchema.optional(),
  decisions: z.string().trim().min(1),
  report: z.string().trim().min(1),
  "dry-run": z.boolean(),
});

function readDecisions(path: string): MatchDecisions | null {
  if (!existsSync(path)) return {};
  const parsed = matchDecisionsSchema.safeParse(JSON.parse(readFileSync(path, "utf8")));
  if (parsed.success) return parsed.data;
  log.error("the decisions file isn't valid", {
    path,
    problems: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  });
  return null;
}

const GOOGLE_MESSAGES: Record<GoogleSheetSourceError, string> = {
  not_configured: "Google Sheets isn't set up: add the GOOGLE_* settings to .env.local (see .env.example).",
  not_connected: "No Google account is connected: an admin connects one in Settings → Google Sheets.",
  reconnect_needed: "Google no longer accepts the connected account's access: an admin reconnects it in Settings → Google Sheets.",
  not_found: "No spreadsheet with that id; check the link.",
  no_access: "The connected Google account can't open that spreadsheet; share it with that account or connect one that can.",
  no_spreadsheet: "No sheet to read: save the portfolio sheet in Settings → Google Sheets, or pass --spreadsheet or --file.",
};

/** Problems that only mean "no Google sheet is set up", so the old default file may still be read. */
const NO_GOOGLE_SHEET: readonly GoogleSheetSourceError[] = ["not_configured", "not_connected", "no_spreadsheet"];

async function openFile(file: string): Promise<SheetBook | null> {
  if (!existsSync(file)) {
    log.error("no sheet file; pass --spreadsheet <id or link>, or download the sheet as .xlsx and pass --file", { file });
    return null;
  }
  log.info("reading sheet file", { file });
  return loadWorkbook(file);
}

/**
 * The spreadsheet to import, first match wins: --spreadsheet, --file, the
 * sheet saved in Settings → Google Sheets, and last the old default file.
 */
async function openBook(args: z.infer<typeof argsSchema>): Promise<SheetBook | null> {
  if (args.file && !args.spreadsheet) return openFile(args.file);
  const opened = await openPortfolioSpreadsheet(args.spreadsheet);
  if (opened.ok) {
    log.info("reading Google spreadsheet", { title: opened.value.title });
    return opened.value.book;
  }
  if (!args.spreadsheet && NO_GOOGLE_SHEET.includes(opened.error) && existsSync(DEFAULT_FILE)) return openFile(DEFAULT_FILE);
  log.error(GOOGLE_MESSAGES[opened.error]);
  return null;
}

/** The report as Markdown, for a person to read and to answer the open matches in the decisions file. */
function toMarkdown(report: SheetImportReport, dryRun: boolean): string {
  const lines = [`# Sheet import ${dryRun ? "(dry run)" : ""}`, "", `${report.rows} rows read.`, ""];
  const section = (title: string, items: string[]) => {
    lines.push(`## ${title} (${items.length})`, "", ...(items.length > 0 ? items : ["None."]), "");
  };
  section(
    "Needs a decision",
    report.unsure.map(
      (item) => `- "${item.name}" (row ${item.row}): ${item.candidates.map((c) => `\`${c.slug}\` ${c.name}`).join(" · ") || "no close name; new?"}`,
    ),
  );
  section(
    "Fills gaps in existing projects",
    report.enriched.map(
      (item) =>
        `- **${item.name}** → \`${item.slug}\` (${item.status}${item.reason ? `: ${item.reason}` : ""})\n${item.changes.map((change) => `  - ${change.field}: ${change.detail}`).join("\n")}`,
    ),
  );
  section(
    "New drafts",
    report.created.map((item) => `- ${item.name} → \`${item.slug}\` (${item.status}${item.reason ? `: ${item.reason}` : ""})`),
  );
  section(
    "Nothing new to add",
    report.unchanged.map((item) => `- ${item.name} → \`${item.slug}\``),
  );
  section(
    "People added (AE names as account managers, the rest as designers)",
    [...report.people.created, ...report.people.wouldCreate].map((name) => `- ${name}`),
  );
  section(
    "Names that fit several people, left out",
    report.people.ambiguous.map((entry) => `- ${entry.name}: ${entry.candidates.join(" / ")}`),
  );
  section(
    "Rows with only a name",
    report.empty.map((name) => `- ${name}`),
  );
  section(
    "Skipped by decision",
    report.skipped.map((name) => `- ${name}`),
  );
  return lines.join("\n");
}

/**
 * Imports the portfolio sheet, straight from Google Sheets through the account
 * connected in Settings, or from an .xlsx download (links behind "Here" survive either way).
 *   pnpm sheets:import [--decisions .data/sheets/decisions.json] [--dry-run]   (the sheet saved in Settings)
 *   pnpm sheets:import --spreadsheet <id or link> [...]
 *   pnpm sheets:import --file .data/sheets/portfolio.xlsx [...]
 * Fills gaps in existing projects and drafts new ones. Names the code can't
 * match exactly are listed in the report; answer them in the decisions file
 * ({"Sheet name": "existing-slug" | "new" | "skip"}) and run again.
 */
async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      spreadsheet: { type: "string" },
      decisions: { type: "string", default: ".data/sheets/decisions.json" },
      report: { type: "string", default: ".data/sheets/report.md" },
      "dry-run": { type: "boolean", default: false },
    },
    strict: true,
  });
  const parsed = argsSchema.safeParse(values);
  if (!parsed.success) {
    log.error("invalid arguments", { problems: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) });
    return 1;
  }
  const args = parsed.data;
  const fileDecisions = readDecisions(args.decisions);
  if (!fileDecisions) return 1;
  // Decisions saved in Settings, with the file's winning where both name a row.
  const decisions = { ...(await loadSavedDecisions()), ...fileDecisions };
  const book = await openBook(args);
  if (!book) return 1;

  // A real run takes the same lock as Settings, so the two never write at once.
  const run = args["dry-run"] ? null : await beginSheetRun(ACTOR);
  if (!args["dry-run"] && !run) {
    log.error("an import is already running (from Settings or another terminal); try again when it finishes");
    return 1;
  }
  // Saved so Settings can show the bar for an import started here.
  const progress = run ? runProgressRecorder(run) : null;
  const result = await runSheetImport({
    book,
    decisions,
    dryRun: args["dry-run"],
    log,
    onProgress: (step) => progress?.record({ done: step.done, total: step.total, label: step.name }),
  }).catch(async (error: unknown) => {
    await progress?.settled();
    if (run) await endSheetRun(run, { error: "The CLI import stopped with an unexpected error." });
    throw error;
  });
  await progress?.settled();
  if (!result.ok) {
    if (run) await endSheetRun(run, { error: "The sheet has no portfolio tab." });
    log.error('the sheet has no "2022-2026" tab');
    return 1;
  }
  if (run) await endSheetRun(run, { report: result.value });
  writeFileSync(args.report, toMarkdown(result.value, args["dry-run"]));
  const { value } = result;
  const count = (status: string) => [...value.enriched, ...value.created].filter((item) => item.status === status).length;
  log.info("sheet import finished", {
    dryRun: args["dry-run"],
    rows: value.rows,
    needsDecision: value.unsure.length,
    wouldUpdate: count("would_update"),
    updated: count("updated"),
    wouldCreate: count("would_create"),
    created: count("created"),
    needsClaude: count("needs_claude"),
    failed: count("failed"),
    unchanged: value.unchanged.length,
    emptyRows: value.empty.length,
    report: args.report,
  });
  return 0;
}

main()
  .catch((error: unknown) => {
    log.error("sheet import failed", { error });
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exitCode = code;
  });
