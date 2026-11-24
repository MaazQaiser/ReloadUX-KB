import { parseArgs } from "node:util";
import { z } from "zod";
import { closeDb } from "@/server/db/client";
import { logger } from "@/server/logger";
import { mergePeople } from "@/server/services/merge-people";

const log = logger.child({ script: "merge-people" });

const argsSchema = z.object({ from: z.string().trim().min(1), into: z.string().trim().min(1), "dry-run": z.boolean() });

/**
 * Folds a duplicate person into the real one, by slug:
 *   pnpm people:merge --from ayan --into ayaan-ali [--dry-run]
 * Projects naming the duplicate name the real person instead; the duplicate is soft-deleted.
 */
async function main(): Promise<number> {
  const { values } = parseArgs({
    options: { from: { type: "string", default: "" }, into: { type: "string", default: "" }, "dry-run": { type: "boolean", default: false } },
    strict: true,
  });
  const args = argsSchema.safeParse(values);
  if (!args.success) {
    log.error("pass --from <slug> --into <slug>");
    return 1;
  }
  const result = await mergePeople(args.data.from, args.data.into, { actor: "system:merge-people", dryRun: args.data["dry-run"] });
  if (!result.ok) {
    log.error(result.error === "not_found" ? "no person with one of those slugs" : "those slugs are the same person");
    return 1;
  }
  log.info("people merged", { dryRun: args.data["dry-run"], ...result.value });
  return 0;
}

main()
  .catch((error: unknown) => {
    log.error("merge failed", { error });
    return 1;
  })
  .then(async (code) => {
    await closeDb();
    process.exitCode = code;
  });
