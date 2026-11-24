import "server-only";
import { NOTION_PLATFORM_PRODUCT_TYPES, RESERVED_PROJECT_SLUGS, TAG_LIST_NAMES, type TagListName } from "@/lib/constants";
import { toSlug } from "@/lib/slug";
import type { TagCatalog } from "@/lib/tag-catalog";
import { httpUrlSchema, type Link } from "@/schemas/common";
import type { ImportNotes } from "@/schemas/notion-import";
import type { ProjectInput } from "@/schemas/project";
import type { Extraction } from "@/server/ai/project-extractor";
import { dateOf, listOf, textOf, type PlainProperties } from "./properties";

/** The Notion columns the import reads directly, without Claude. */
export const NOTION_COLUMNS = {
  name: "Project Name",
  type: "Type",
  industry: "Industry",
  platform: "Platform/ Technology",
  lead: "Lead",
  resource: "Resource",
  assignee: "Assignee",
  nature: "Project Nature",
  start: "Start Date",
  end: "End Date",
} as const;

/** A draft minus its people, which the import fills in once it has looked them up. */
export type DraftFields = Omit<ProjectInput, "lead_designer" | "designers">;

export type DraftError = "no_name" | "no_product_type" | "no_summary";

const LINK_FIELDS = { live: "live_url", case_study: "case_study_url", figma: "figma_files", prototype: "prototype_url", drive: "drive_folder" } as const;

/** "Usecase" rows are AI use-case write-ups, not delivered projects (import decision, SPEC.md). */
export function isUseCase(properties: PlainProperties): boolean {
  const types = properties[NOTION_COLUMNS.type];
  const tagged = Array.isArray(types) && types.some((type) => /^use ?case$/i.test(type.trim()));
  return tagged || /\buse ?case\b/i.test(textOf(properties, NOTION_COLUMNS.name) ?? "");
}

export function slugForName(name: string): string {
  const slug = toSlug(name).slice(0, 90).replace(/-+$/, "");
  return RESERVED_PROJECT_SLUGS.includes(slug) ? `${slug}-project` : slug;
}

function toDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function cleanText(value: string | null | undefined, max: number): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

const MOBILE_TYPES = new Set<string>(["mobile_app_ios", "mobile_app_android", "cross_platform_app"]);

/**
 * Notion's Platform column names some product types outright (SPEC.md, 2026-11-16), so the code
 * maps them rather than leaving it to Claude, unless Claude already found a mobile type.
 */
function addPlatformProductTypes(properties: PlainProperties, productTypes: string[], notes: ImportNotes): void {
  for (const value of listOf(properties, NOTION_COLUMNS.platform)) {
    const key = value.trim().toLowerCase();
    if (!Object.hasOwn(NOTION_PLATFORM_PRODUCT_TYPES, key)) continue;
    const type = NOTION_PLATFORM_PRODUCT_TYPES[key as keyof typeof NOTION_PLATFORM_PRODUCT_TYPES];
    notes.unmatched = notes.unmatched.filter((entry) => entry.value.trim().toLowerCase() !== key);
    if (productTypes.some((existing) => MOBILE_TYPES.has(existing))) continue;
    productTypes.push(type);
    notes.warnings.push(`Notion's Platform says "${value.trim()}" without iOS or Android, so it was set to cross-platform app.`);
  }
}

/**
 * Turns Claude's reading of a page into draft fields. Claude proposes; this
 * decides: only known tag keys stay, only links that literally appear in
 * the source stay, and dates, name and status come from Notion's columns.
 */
export function buildDraft(
  properties: PlainProperties,
  extraction: Extraction,
  catalog: TagCatalog,
  sourceText: string,
  now: Date,
): { ok: true; draft: DraftFields; notes: ImportNotes } | { ok: false; error: DraftError; notes: ImportNotes } {
  const notes: ImportNotes = {
    unmatched: [...extraction.unmatched],
    conflicts: [...extraction.conflicts],
    sources: [...extraction.sources],
    warnings: [],
  };

  const tags = (list: TagListName, values: readonly string[]): string[] => {
    const known = new Set(catalog[list].keys);
    const kept = [...new Set(values.filter((value) => known.has(value)))];
    for (const value of values) if (!known.has(value)) notes.unmatched.push({ field: list, value });
    return kept;
  };
  const [industry] = tags("industry", [extraction.industry]);
  const listed = Object.fromEntries(
    TAG_LIST_NAMES.filter((list) => list !== "industry").map((list) => [list, tags(list, extraction[list as Exclude<TagListName, "industry">])]),
  ) as Record<Exclude<TagListName, "industry">, string[]>;
  addPlatformProductTypes(properties, listed.product_types, notes);
  if (!industry) notes.warnings.push(`Industry "${extraction.industry}" isn't a known value, so it was set to other.`);
  if ((industry ?? "other") === "other") {
    // Said by the code, not left to the model: the editor needs Notion's own industries to pick or add one.
    for (const value of listOf(properties, NOTION_COLUMNS.industry)) {
      if (!notes.unmatched.some((entry) => entry.field === "industry" && entry.value === value)) notes.unmatched.push({ field: "industry", value });
    }
  }

  const links: Record<(typeof LINK_FIELDS)[keyof typeof LINK_FIELDS], Link[]> = {
    live_url: [],
    case_study_url: [],
    figma_files: [],
    prototype_url: [],
    drive_folder: [],
  };
  for (const link of extraction.links) {
    const url = httpUrlSchema.safeParse(link.url.trim());
    if (!url.success || !sourceText.includes(link.url.trim())) {
      notes.warnings.push(`Left out a link that isn't in the Notion page as written: ${link.url.slice(0, 200)}`);
      continue;
    }
    const field = LINK_FIELDS[link.kind];
    if (!links[field].some((existing) => existing.url === url.data)) {
      links[field].push({ label: cleanText(link.label, 200) ?? link.kind, url: url.data });
    }
  }

  const name = cleanText(textOf(properties, NOTION_COLUMNS.name), 200);
  if (!name) return { ok: false, error: "no_name", notes };
  if (listed.product_types.length === 0) return { ok: false, error: "no_product_type", notes };
  const summary = cleanText(extraction.summary, 20_000);
  if (!summary) return { ok: false, error: "no_summary", notes };

  const start = toDate(dateOf(properties, NOTION_COLUMNS.start)?.start);
  let delivery = toDate(dateOf(properties, NOTION_COLUMNS.end)?.start);
  if (start && delivery && delivery < start) {
    notes.conflicts.push("Notion's End Date is before its Start Date, so the delivery date was left out.");
    delivery = undefined;
  }

  // Notion has no status column: an end date in the past means delivered, a future one ongoing.
  let status: ProjectInput["status"];
  if (delivery) status = delivery <= now ? "delivered" : "ongoing";
  else {
    status = "delivered";
    notes.warnings.push("Notion has no End Date, so the status was set to delivered as a placeholder.");
  }

  notes.warnings.push("Marked NDA until a reviewer confirms the client allows sharing.");

  return {
    ok: true,
    notes,
    draft: {
      name,
      slug: slugForName(name),
      client_name: cleanText(extraction.client_name, 200),
      country: cleanText(extraction.country, 200),
      industry: industry ?? "other",
      status,
      // Notion fills Project Nature on few pages; client unless it says internal (SPEC.md, 2026-11-24).
      project_nature: /^internal$/i.test(textOf(properties, NOTION_COLUMNS.nature) ?? "") ? "internal" : "client",
      nda: true,
      ...listed,
      personas: [...new Set(extraction.personas.map((persona) => persona.trim()).filter(Boolean))].slice(0, 10).map((p) => p.slice(0, 200)),
      start_date: start,
      delivery_date: delivery,
      ...links,
      summary,
      challenge: cleanText(extraction.challenge, 20_000),
      what_we_did: cleanText(extraction.what_we_did, 20_000),
      outcomes: cleanText(extraction.outcomes, 20_000),
      testimonial: cleanText(extraction.testimonial, 20_000),
      metrics: extraction.metrics
        .map((metric) => ({ label: metric.label.trim().slice(0, 200), value: metric.value.trim().slice(0, 200) }))
        .filter((metric) => metric.label && metric.value),
    },
  };
}
