import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { closeDb } from "@/server/db/client";
import { logger } from "@/server/logger";
import { runNotionBackfill, type NotionBackfillReport } from "@/server/services/notion-backfill";

const log = logger.child({ script: "notion-backfill" });

function toMarkdown(report: NotionBackfillReport, dryRun: boolean): string {
  const { people } = report;
  return [
    `# Notion backfill${dryRun ? " (dry run)" : ""}`,
    "",
    `${report.pages} imported pages read; ${report.changes.length} projects change.`,
    "",
    `## People ${dryRun ? "to add" : "added"} (${(dryRun ? people.wouldCreate : people.created).length})`,
    "",
    ...(dryRun ? people.wouldCreate : people.created).map((name) => `- ${name}`),
    "",
    `## Names that fit several people, left out (${people.ambiguous.length})`,
    "",
    ...people.ambiguous.map((entry) => `- ${entry.name}: ${entry.candidates.join(" / ")}`),
    "",
    "## Projects",
    "",
    ...report.changes.map(
      (change) =>
        `- **${change.title}** → \`${change.slug}\` (${change.status}${change.reason ? `: ${change.reason}` : ""})` +
        (change.designersAdded.length > 0 ? `\n  - designers: ${change.designersAdded.join(", ")}` : "") +
        (change.nature ? "\n  - project nature: internal" : ""),
    ),
  ].join("\n");
}

/**
 * Reads Notion's Resource, Assignee and Project Nature columns, which the first
 * import skipped, into the projects it made. No Notion or Claude calls: it uses
 * the pages staged by `pnpm notion:import`.
 *   pnpm notion:backfill [--dry-run] [--report .data/notion-backfill.md]
 */
async function main(): Promise<number> {
  const { values } = parseArgs({
    options: { "dry-run": { type: "boolean", default: false }, report: { type: "string", default: ".data/notion-backfill.md" } },
    strict: true,
  });
  const dryRun = values["dry-run"] ?? false;
  const report = await runNotionBackfill({ dryRun, log });
  writeFileSync(values.report ?? ".data/notion-backfill.md", toMarkdown(report, dryRun));
  log.info("notion backfill finished", {
    dryRun,
    pages: report.pages,
    projects: report.changes.length,
    failed: report.changes.filter((change) => change.status === "failed").length,
    peopleAdded: (dryRun ? report.people.wouldCreate : report.people.created).length,
    ambiguousNames: report.people.ambiguous.length,
    report: values.report,
  });
  return 0;
}

main()
  .catch((error: unknown) => {
    log.error("notion backfill failed", { error });
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exitCode = code;
  });
