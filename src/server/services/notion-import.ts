import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { mapWithConcurrency } from "@/lib/concurrency";
import { err, ok, type Result } from "@/lib/result";
import type { TagCatalog } from "@/lib/tag-catalog";
import type { ImportItem, ImportItemStatus, ImportNotes } from "@/schemas/notion-import";
import { AI_CONFIG } from "@/server/ai/config";
import { getClaude } from "@/server/ai/claude";
import { extractProject } from "@/server/ai/project-extractor";
import type { Logger } from "@/server/logger";
import { createNotionClient, type NotionClient, type NotionPage } from "@/server/notion/client";
import { NOTION_API } from "@/server/notion/config";
import { buildDraft, isUseCase, NOTION_COLUMNS, slugForName, type DraftError } from "@/server/notion/draft-mapping";
import { blocksToMarkdown } from "@/server/notion/markdown";
import { isFilled, listOf, propertiesToPlain, textOf, type PlainProperties } from "@/server/notion/properties";
import { findImportItemByPageId, recordImportResult, stageImportItem } from "@/server/repositories/notion-import-items";
import { findProjectStateBySlug } from "@/server/repositories/projects";
import { getNotionAccessToken } from "@/server/services/notion-connection";
import { ImportPeople } from "@/server/services/import-people";
import { resourceNames } from "@/server/services/notion-backfill";
import { findOrCreatePersonByName } from "@/server/services/people";
import { listPeople } from "@/server/repositories/people";
import { saveProject } from "@/server/services/projects";
import { getTagCatalog } from "@/server/services/tags";

const ACTOR = "system:notion-import";
/** Stands in when Notion has no Lead, so the draft can be saved; inactive, so editors must pick a real one. */
const UNASSIGNED_LEAD = "Unassigned (Notion import)";

const DRAFT_ERRORS: Record<DraftError, string> = {
  no_name: "The Notion row has no Project Name.",
  no_product_type: "Couldn't tell what was built (no product type matched); add Project Type or Platform in Notion.",
  no_summary: "Couldn't write a summary from the page.",
};

export interface NotionImportOptions {
  dataSourceId: string;
  /** How many rows to import, most complete first. */
  limit: number;
  /** Reads Notion and reports what would happen; no Claude calls, no writes. */
  dryRun: boolean;
  /** Re-reads pages even if Notion hasn't changed them, e.g. after adding tag values or changing the prompt. */
  refresh?: boolean;
  log: Logger;
  /** Injected in tests. */
  notion?: NotionClient;
  claude?: Anthropic;
  now?: () => Date;
}

export type ItemOutcome = { title: string; status: ImportItemStatus | "unchanged" | "would_import"; reason?: string; slug?: string };

export interface NotionImportReport {
  rows: number;
  useCasesSkipped: number;
  selected: number;
  items: ItemOutcome[];
}

export type NotionImportError = "not_configured" | "not_connected" | "no_claude";

interface Row {
  page: NotionPage;
  properties: PlainProperties;
  title: string;
}

/** Most complete rows first, so a trial shows the mapping with the most to work with. */
function selectRows(pages: NotionPage[], limit: number): { selected: Row[]; useCases: number } {
  const rows = pages.map((page) => {
    const properties = propertiesToPlain(page.properties);
    return { page, properties, title: textOf(properties, NOTION_COLUMNS.name) ?? "(untitled)" };
  });
  const projects = rows.filter((row) => !isUseCase(row.properties));
  const filled = (row: Row) => Object.values(row.properties).filter(isFilled).length;
  projects.sort((a, b) => filled(b) - filled(a) || b.page.last_edited_time.localeCompare(a.page.last_edited_time));
  return { selected: projects.slice(0, limit), useCases: rows.length - projects.length };
}

async function resolveLeads(names: string[]): Promise<Result<{ lead: string; designers: string[]; placeholder: boolean }, string>> {
  const ids: string[] = [];
  for (const name of names) {
    const person = await findOrCreatePersonByName(name, ACTOR);
    if (!person.ok) return err(`Couldn't match the Lead "${name}" to a person.`);
    if (!ids.includes(person.value.id)) ids.push(person.value.id);
  }
  const [lead, ...designers] = ids;
  if (lead) return ok({ lead, designers, placeholder: false });
  const placeholder = await findOrCreatePersonByName(UNASSIGNED_LEAD, ACTOR, { active: false });
  return placeholder.ok ? ok({ lead: placeholder.value.id, designers: [], placeholder: true }) : err("Couldn't create the placeholder lead.");
}

/** Why an existing project with this slug must not be written over, or null if the import may write it. */
async function slugBlocker(slug: string, staged: ImportItem): Promise<string | null> {
  const existing = await findProjectStateBySlug(slug);
  if (!existing) return null;
  if (existing.id !== staged.project_id) return `A project with the slug "${slug}" already exists and didn't come from this Notion page.`;
  if (existing.deleted) return "An editor deleted the project made from this page, so it wasn't re-created.";
  if (existing.reviewStatus !== "draft") return "The draft from this page was already reviewed, so it wasn't overwritten.";
  return null;
}

async function importRow(row: Row, notion: NotionClient, claude: Anthropic, catalog: TagCatalog, now: Date, refresh: boolean): Promise<ItemOutcome> {
  const { page, properties, title } = row;
  const known = await findImportItemByPageId(page.id);
  // Failed pages are retried every run; imported and skipped ones only when Notion changed them (or on --refresh).
  const settled = known?.status === "imported" || known?.status === "skipped";
  if (!refresh && settled && known.notion_last_edited_at.getTime() === new Date(page.last_edited_time).getTime()) {
    return { title, status: "unchanged" };
  }

  const blocks = await notion.pageBlocks(page.id);
  const { markdown, truncated } = blocksToMarkdown(blocks.nodes, NOTION_API.maxMarkdownChars);
  const staged = await stageImportItem(
    {
      notion_page_id: page.id,
      notion_url: page.url,
      title: title.slice(0, 500),
      properties,
      content_markdown: markdown,
      content_truncated: truncated || blocks.truncated,
      notion_last_edited_at: new Date(page.last_edited_time),
    },
    ACTOR,
  );
  const finish = async (status: ImportItemStatus, reason: string | null, notes: ImportNotes | null, projectId: string | null): Promise<ItemOutcome> => {
    await recordImportResult(staged.id, { status, reason, notes, project_id: projectId ?? staged.project_id ?? null }, ACTOR);
    return { title, status, ...(reason ? { reason } : {}) };
  };

  const extracted = await extractProject(claude, catalog, { row: properties, markdown, truncated: staged.content_truncated });
  if (!extracted.ok) return finish("failed", `Claude couldn't read the page (${extracted.error.kind}: ${extracted.error.detail}).`, null, null);
  const { extraction, model, promptVersion } = extracted.value;

  const built = buildDraft(properties, extraction, catalog, `${JSON.stringify(properties)}\n${markdown}`, now);
  const notes = { ...built.notes, model, promptVersion };
  if (!built.ok) return finish("failed", DRAFT_ERRORS[built.error], notes, null);
  if (staged.content_truncated) notes.warnings.push("The Notion page was very long and only its start was read.");

  const blocker = await slugBlocker(built.draft.slug, staged);
  if (blocker) return finish("skipped", blocker, notes, null);

  const leads = await resolveLeads(listOf(properties, NOTION_COLUMNS.lead));
  if (!leads.ok) return finish("failed", leads.error, notes, null);
  // Resource and Assignee name the rest of the team; they join the designers.
  const resourcePeople = new ImportPeople(await listPeople(), { actor: ACTOR, dryRun: false });
  await resourcePeople.settle(resourceNames(properties), "designer");
  const designers = [...leads.value.designers];
  for (const id of resourcePeople.idsFor(resourceNames(properties))) if (id !== leads.value.lead && !designers.includes(id)) designers.push(id);
  if (leads.value.placeholder) notes.warnings.push("Notion has no Lead for this project; pick the lead designer.");

  const saved = await saveProject(
    { ...built.draft, lead_designer: leads.value.lead, designers },
    { actor: ACTOR, reviewStatus: "draft", source: "notion", notionPageId: page.id },
  );
  if (!saved.ok) {
    const detail = saved.error.kind === "invalid" ? saved.error.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ") : "unknown people";
    return finish("failed", `The draft didn't pass validation (${detail.slice(0, 400)}).`, notes, null);
  }
  const outcome = await finish("imported", null, notes, saved.value.id);
  return { ...outcome, slug: saved.value.slug };
}

/**
 * The Notion import (SPEC migration steps 2 to 4): reads the portfolio
 * database, stages each page, has Claude draft a project from it and saves
 * the draft for review. Safe to re-run: unchanged pages are skipped, drafts
 * are updated by slug, and reviewed projects are never overwritten.
 */
export async function runNotionImport(options: NotionImportOptions): Promise<Result<NotionImportReport, NotionImportError>> {
  const { log } = options;
  const token = options.notion ? null : await getNotionAccessToken();
  if (token && !token.ok) return err(token.error);
  const notion = options.notion ?? createNotionClient(token?.ok ? token.value : "");
  const claude = options.claude ?? getClaude();
  if (!claude && !options.dryRun) return err("no_claude");

  const pages = await notion.queryDataSource(options.dataSourceId);
  const { selected, useCases } = selectRows(pages, options.limit);
  log.info("notion rows read", { rows: pages.length, useCasesSkipped: useCases, selected: selected.length });

  if (options.dryRun || !claude) {
    const items = selected.map((row): ItemOutcome => ({ title: row.title, status: "would_import", slug: slugForName(row.title) }));
    return ok({ rows: pages.length, useCasesSkipped: useCases, selected: selected.length, items });
  }

  // Two rows with the same name would race for one slug; the first (most complete) one wins this run.
  const seen = new Set<string>();
  const duplicates: ItemOutcome[] = [];
  const unique = selected.filter((row) => {
    const slug = slugForName(row.title);
    if (!seen.has(slug)) return seen.add(slug);
    duplicates.push({ title: row.title, status: "skipped", reason: `Another Notion row in this run has the same name ("${row.title}"); rename one in Notion.` });
    return false;
  });

  const catalog = await getTagCatalog();
  const now = (options.now ?? (() => new Date()))();
  const imported = await mapWithConcurrency(unique, AI_CONFIG.notionImport.concurrency, async (row) => {
    try {
      const outcome = await importRow(row, notion, claude, catalog, now, options.refresh ?? false);
      log.info("notion page", { title: outcome.title, status: outcome.status, reason: outcome.reason, slug: outcome.slug });
      return outcome;
    } catch (error) {
      // One bad page mustn't stop the run; it stays pending and is retried next time.
      log.error("notion page failed unexpectedly", { title: row.title, notionPageId: row.page.id, error });
      return { title: row.title, status: "failed" as const, reason: "Unexpected error; see the logs. It will be retried on the next run." };
    }
  });
  for (const duplicate of duplicates) log.info("notion page", { title: duplicate.title, status: duplicate.status, reason: duplicate.reason });
  return ok({ rows: pages.length, useCasesSkipped: useCases, selected: selected.length, items: [...imported, ...duplicates] });
}
