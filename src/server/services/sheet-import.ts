import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import type { TagCatalog } from "@/lib/tag-catalog";
import { err, ok, type Result } from "@/lib/result";
import type { Project } from "@/schemas/project";
import { getClaude } from "@/server/ai/claude";
import { extractProject } from "@/server/ai/project-extractor";
import type { Logger } from "@/server/logger";
import { buildDraft, slugForName } from "@/server/notion/draft-mapping";
import type { PlainProperties } from "@/server/notion/properties";
import { listPeople } from "@/server/repositories/people";
import { findProjectBySlug, findProjectStateBySlug, listAllVisibleProjects, listDraftProjects } from "@/server/repositories/projects";
import { enrichProject, storyFields, toInput, type FieldChange } from "@/server/sheets/enrich";
import { matchKey, matchProject, type MatchDecisions } from "@/server/sheets/matching";
import { isEmptyProject, SHEET_TABS, toSheetProject, type SheetProject, FORM_COLUMNS, PORTFOLIO_COLUMNS } from "@/server/sheets/sheet-project";
import type { SheetBook, SheetRecord } from "@/server/sheets/workbook";
import { ImportPeople } from "@/server/services/import-people";
import { findOrCreatePersonByName } from "@/server/services/people";
import { saveProject } from "@/server/services/projects";
import { getTagCatalog } from "@/server/services/tags";

const ACTOR = "system:sheet-import";
/** Stands in when the sheet names nobody we know, so a new draft can be saved; inactive, so editors pick the real lead. */
const UNASSIGNED_LEAD = "Unassigned (Sheet import)";
/** Placeholders earlier imports left as lead; a sheet name may take their place. */
const PLACEHOLDER_LEADS = ["Unassigned (Notion import)", UNASSIGNED_LEAD];

export interface SheetImportOptions {
  /** The portfolio spreadsheet, from an .xlsx file or from Google Sheets. */
  book: SheetBook;
  decisions: MatchDecisions;
  /** Reads everything and reports what would change; no Claude calls, no writes. */
  dryRun: boolean;
  log: Logger;
  /** Called after each sheet row, for a progress bar. */
  onProgress?: (progress: { done: number; total: number; name: string }) => void;
  /** Injected in tests. */
  claude?: Anthropic | null;
  now?: () => Date;
}

type Status = "would_update" | "updated" | "would_create" | "created" | "needs_claude" | "failed" | "skipped";

export interface SheetImportReport {
  rows: number;
  /** Rows with nothing but a name: section headings and projects nobody filled in. */
  empty: string[];
  unsure: {
    name: string;
    row: number;
    candidates: { slug: string; name: string }[];
  }[];
  /** Rows a decision said to skip. */
  skipped: string[];
  /** Matched rows with nothing the record doesn't already have. */
  unchanged: { name: string; slug: string }[];
  enriched: {
    name: string;
    slug: string;
    status: Status;
    changes: FieldChange[];
    reason?: string;
  }[];
  created: { name: string; slug: string; status: Status; reason?: string }[];
  /** People the sheet added (or would add), and names that fit several people and were left out. */
  people: ReturnType<ImportPeople["summary"]>;
}

export type SheetImportError = "missing_tab";

function readSheetProjects(book: SheetBook): Result<{ projects: SheetProject[]; empty: string[] }, SheetImportError> {
  const portfolioRecords = book.records(SHEET_TABS.portfolio.name, SHEET_TABS.portfolio.headerRow);
  if (!portfolioRecords) return err("missing_tab");
  const formRecords = book.records(SHEET_TABS.form.name, SHEET_TABS.form.headerRow) ?? [];

  // A form answer belongs to the portfolio row with the same name; the latest answer wins.
  const forms = new Map<string, SheetRecord>();
  for (const record of formRecords) {
    const key = matchKey(record.cells[FORM_COLUMNS.name]?.text ?? "");
    if (key) forms.set(key, record);
  }

  const projects: SheetProject[] = [];
  const empty: string[] = [];
  for (const record of portfolioRecords) {
    const name = record.cells[PORTFOLIO_COLUMNS.name]?.text ?? "";
    const project = toSheetProject(record, forms.get(matchKey(name)));
    if (!project) continue;
    if (isEmptyProject(project)) empty.push(project.name);
    else projects.push(project);
  }
  return ok({ projects, empty });
}

/** What Claude reads for a new project: the sheet's facts as the row, its sections as the page. */
function extractionInput(sheet: SheetProject): {
  row: PlainProperties;
  markdown: string;
} {
  const row: PlainProperties = {
    [PORTFOLIO_COLUMNS.name]: sheet.name,
    ...sheet.facts,
  };
  const sections = [
    ["Overview", sheet.story.overview],
    ["Problem statement / challenges", sheet.story.challenge],
    ["Our approach", sheet.story.approach],
    ["Solution", sheet.story.solution],
    ["Results", sheet.story.results],
  ] as const;
  const markdown = sections.flatMap(([title, body]) => (body ? [`## ${title}\n\n${body}`] : [])).join("\n\n");
  return { row, markdown };
}

async function createDraft(
  sheet: SheetProject,
  peopleIds: string[],
  claude: Anthropic,
  catalog: TagCatalog,
  now: Date,
): Promise<{ status: Status; slug: string; reason?: string }> {
  const slug = slugForName(sheet.name);
  const existing = await findProjectStateBySlug(slug);
  if (existing)
    return {
      status: "skipped",
      slug,
      reason: `A project with the slug "${slug}" already exists; map this row to it in the decisions file.`,
    };

  const { row, markdown } = extractionInput(sheet);
  const extracted = await extractProject(claude, catalog, {
    row,
    markdown,
    truncated: false,
  });
  if (!extracted.ok)
    return {
      status: "failed",
      slug,
      reason: `Claude couldn't read the row (${extracted.error.kind}: ${extracted.error.detail}).`,
    };

  const built = buildDraft(row, extracted.value.extraction, catalog, `${JSON.stringify(row)}\n${markdown}`, now);
  if (!built.ok)
    return {
      status: "failed",
      slug,
      reason: `No draft could be made (${built.error}).`,
    };
  const draft = built.draft;
  // The sheet's own sections and links are taken as written; Claude only fills the rest.
  const story = storyFields(sheet);
  for (const field of ["figma_files", "case_study_url", "drive_folder"] as const) {
    draft[field] = [...(draft[field] ?? []), ...sheet.links[field].filter((link) => !(draft[field] ?? []).some((known) => known.url === link.url))];
  }

  let [lead, ...designers] = peopleIds;
  if (!lead) {
    const placeholder = await findOrCreatePersonByName(UNASSIGNED_LEAD, ACTOR, {
      active: false,
    });
    if (!placeholder.ok)
      return {
        status: "failed",
        slug,
        reason: "Couldn't create the placeholder lead.",
      };
    lead = placeholder.value.id;
    designers = [];
  }
  const saved = await saveProject({ ...draft, ...story, lead_designer: lead, designers }, { actor: ACTOR, reviewStatus: "draft", source: "sheet" });
  if (!saved.ok) {
    const detail = saved.error.kind === "invalid" ? saved.error.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ") : "unknown people";
    return {
      status: "failed",
      slug,
      reason: `The draft didn't pass validation (${detail.slice(0, 400)}).`,
    };
  }
  return { status: "created", slug: saved.value.slug };
}

/**
 * The portfolio sheet import (SPEC migration, Sheets): fills gaps in projects
 * that already exist (links, empty story fields, people) and drafts the ones
 * that don't. Only exact name matches and decisions a person wrote are acted
 * on; the rest is reported. Safe to re-run: filled fields are left alone and
 * existing slugs are never re-created.
 */
export async function runSheetImport(options: SheetImportOptions): Promise<Result<SheetImportReport, SheetImportError>> {
  const { log, dryRun } = options;
  const read = readSheetProjects(options.book);
  if (!read.ok) return read;
  const claude = options.claude === undefined ? getClaude() : options.claude;

  const stored = [...(await listAllVisibleProjects()), ...(await listDraftProjects())];
  const bySlug = new Map<string, Project>(stored.map((project) => [project.slug, project]));
  const names = stored.map((project) => ({
    slug: project.slug,
    name: project.name,
  }));
  const everyone = await listPeople();
  const placeholderIds = new Set(everyone.filter((person) => PLACEHOLDER_LEADS.includes(person.name)).map((person) => person.id));
  // Names nobody has become people (SPEC.md, 2026-11-24): AE names as account managers, the rest as designers.
  const sheetPeople = new ImportPeople(everyone, { actor: ACTOR, dryRun });
  await sheetPeople.settle(
    read.value.projects.flatMap((sheet) => (sheet.accountManager ? [sheet.accountManager] : [])),
    "account_manager",
  );
  await sheetPeople.settle(
    read.value.projects.flatMap((sheet) => sheet.people),
    "designer",
  );
  const catalog = await getTagCatalog();
  const now = (options.now ?? (() => new Date()))();

  const report: SheetImportReport = {
    rows: read.value.projects.length + read.value.empty.length,
    empty: read.value.empty,
    unsure: [],
    skipped: [],
    unchanged: [],
    enriched: [],
    created: [],
    people: { created: [], wouldCreate: [], ambiguous: [] },
  };

  const total = read.value.projects.length;
  for (const [index, sheet] of read.value.projects.entries()) {
    try {
      await importRow(sheet);
    } catch (error) {
      // One bad row mustn't stop the run; it's reported and retried next time.
      log.error("sheet row failed unexpectedly", {
        name: sheet.name,
        row: sheet.row,
        error,
      });
      report.enriched.push({
        name: sheet.name,
        slug: "",
        status: "failed",
        changes: [],
        reason: "Unexpected error; see the logs.",
      });
    }
    options.onProgress?.({ done: index + 1, total, name: sheet.name });
  }

  async function importRow(sheet: SheetProject): Promise<void> {
    const match = matchProject(sheet.name, names, options.decisions);
    if (match.kind === "skip") {
      report.skipped.push(sheet.name);
      return;
    }
    if (match.kind === "unsure") {
      report.unsure.push({
        name: sheet.name,
        row: sheet.row,
        candidates: match.candidates.map((slug) => ({
          slug,
          name: bySlug.get(slug)?.name ?? slug,
        })),
      });
      return;
    }
    const peopleIds = sheetPeople.idsFor(sheet.people);

    if (match.kind === "new") {
      const slug = slugForName(sheet.name);
      if (dryRun)
        report.created.push(
          (await findProjectStateBySlug(slug))
            ? { name: sheet.name, slug, status: "skipped", reason: "Already imported." }
            : { name: sheet.name, slug, status: claude ? "would_create" : "needs_claude" },
        );
      else if (!claude)
        report.created.push({
          name: sheet.name,
          slug,
          status: "needs_claude",
          reason: "ANTHROPIC_API_KEY isn't usable, so the row can't be read.",
        });
      else
        report.created.push({
          name: sheet.name,
          ...(await createDraft(sheet, peopleIds, claude, catalog, now)),
        });
      return;
    }

    // Several sheet rows can name one project; each sees what the rows before it added.
    // Re-read before writing so an edit made in the app during the run isn't saved over.
    const project = dryRun ? bySlug.get(match.slug) : ((await findProjectBySlug(match.slug, { includeDrafts: true })) ?? undefined);
    if (!project) return;
    const placeholderLead = placeholderIds.has(project.lead_designer) ? project.lead_designer : null;
    const enrichment = enrichProject(project, sheet, {
      ids: peopleIds,
      placeholderLead,
      nameOf: (id) => sheetPeople.nameOf(id),
      accountManager: sheet.accountManager ? (sheetPeople.idsFor([sheet.accountManager])[0] ?? null) : null,
    });
    if (!enrichment) {
      report.unchanged.push({ name: sheet.name, slug: project.slug });
      return;
    }
    if (dryRun) {
      report.enriched.push({
        name: sheet.name,
        slug: project.slug,
        status: "would_update",
        changes: enrichment.changes,
      });
      bySlug.set(project.slug, enrichment.updated);
      return;
    }
    const saved = await saveProject(
      { ...toInput(project), ...enrichment.patch },
      {
        actor: ACTOR,
        reviewStatus: project.review_status,
        source: project.source,
        notionPageId: project.notion_page_id ?? null,
      },
    );
    if (saved.ok) {
      bySlug.set(project.slug, saved.value);
      report.enriched.push({
        name: sheet.name,
        slug: project.slug,
        status: "updated",
        changes: enrichment.changes,
      });
    } else {
      const detail = saved.error.kind === "invalid" ? saved.error.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ") : "unknown people";
      report.enriched.push({
        name: sheet.name,
        slug: project.slug,
        status: "failed",
        changes: enrichment.changes,
        reason: detail.slice(0, 400),
      });
    }
    log.info("sheet row", {
      name: sheet.name,
      slug: project.slug,
      status: report.enriched.at(-1)?.status,
    });
  }

  report.people = sheetPeople.summary();
  return ok(report);
}
