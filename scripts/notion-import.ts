import { parseArgs } from "node:util";
import { z } from "zod";
import { closeDb } from "@/server/db/client";
import { logger } from "@/server/logger";
import { runNotionImport } from "@/server/services/notion-import";

const log = logger.child({ script: "notion-import" });

const MESSAGES = {
  not_configured: "Notion isn't set up: add the NOTION_* settings to .env.local (see .env.example).",
  not_connected: "No Notion workspace is connected: an admin connects one in Settings → Notion.",
  no_claude: "ANTHROPIC_API_KEY isn't set in .env.local, so pages can't be read. Use --dry-run to only list them.",
} as const;

const argsSchema = z.object({
  "data-source": z.string().trim().min(1, "pass --data-source <id> (the Notion data source of the portfolio database)"),
  limit: z.coerce.number().int().min(1).max(500),
  "dry-run": z.boolean(),
  refresh: z.boolean(),
});

/**
 * Imports Notion portfolio pages as draft projects for review.
 *   pnpm notion:import --data-source <id> [--limit 20] [--dry-run] [--refresh]
 * Safe to run twice: unchanged pages are skipped (unless --refresh, used after
 * adding tag values or changing the prompt) and reviewed projects are never
 * overwritten. --dry-run lists the rows it would take, with no Claude
 * calls and no writes.
 */
async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      "data-source": { type: "string", default: "" },
      limit: { type: "string", default: "20" },
      "dry-run": { type: "boolean", default: false },
      refresh: { type: "boolean", default: false },
    },
    strict: true,
  });
  const args = argsSchema.safeParse(values);
  if (!args.success) {
    log.error("invalid arguments", { problems: args.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) });
    return 1;
  }

  const result = await runNotionImport({
    dataSourceId: args.data["data-source"],
    limit: args.data.limit,
    dryRun: args.data["dry-run"],
    refresh: args.data.refresh,
    log,
  });
  if (!result.ok) {
    log.error(MESSAGES[result.error]);
    return 1;
  }
  if (args.data["dry-run"]) {
    for (const item of result.value.items) log.info("would import", { title: item.title, slug: item.slug });
  }
  const counts = Object.fromEntries(
    [...new Set(result.value.items.map((item) => item.status))].map((status) => [status, result.value.items.filter((item) => item.status === status).length]),
  );
  log.info("notion import finished", { dryRun: args.data["dry-run"], rows: result.value.rows, useCasesSkipped: result.value.useCasesSkipped, selected: result.value.selected, ...counts });
  return 0;
}

main()
  .catch((error: unknown) => {
    log.error("notion import failed", { error });
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exitCode = code;
  });
