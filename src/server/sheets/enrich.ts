import "server-only";
import type { Link } from "@/schemas/common";
import { projectInputSchema, type Project, type ProjectInput } from "@/schemas/project";
import type { SheetProject } from "./sheet-project";

const LINK_FIELDS = ["figma_files", "case_study_url", "drive_folder"] as const;
type StoryField = "challenge" | "what_we_did" | "outcomes" | "testimonial";
const MAX_STORY = 20_000;

/** One field the import would fill, for the dry-run report. */
export interface FieldChange {
  field: string;
  detail: string;
}

type Patch = Partial<Pick<Project, (typeof LINK_FIELDS)[number] | StoryField | "lead_designer" | "designers" | "account_manager">>;

export interface Enrichment {
  /** The whole record with the gaps filled, ready to save. */
  input: ProjectInput;
  /** The stored record as it will read after saving, for rows later in the same run. */
  updated: Project;
  changes: FieldChange[];
}

/** The sheet's sections, mapped onto the record's story fields. Overview stays out: every project already has a summary. */
export function storyFields(sheet: SheetProject): Partial<Record<StoryField, string>> {
  const { challenge, approach, solution, results, testimonial } = sheet.story;
  const whatWeDid = [approach, solution].filter(Boolean).join("\n\n");
  return {
    ...(challenge && { challenge: challenge.slice(0, MAX_STORY) }),
    ...(whatWeDid && { what_we_did: whatWeDid.slice(0, MAX_STORY) }),
    ...(results && { outcomes: results.slice(0, MAX_STORY) }),
    ...(testimonial && { testimonial: testimonial.slice(0, MAX_STORY) }),
  };
}

/** The record's own fields, without what the database adds. Stored records were validated on save, so this only strips. */
export function toInput(project: Project): ProjectInput {
  return projectInputSchema.parse(project);
}

function preview(value: string): string {
  const flat = value.replace(/\s+/g, " ");
  return flat.length > 80 ? `${flat.slice(0, 80)}…` : flat;
}

/**
 * What the sheet adds to a project that already exists. It only fills gaps:
 * links the record doesn't have yet, story fields that are empty, and people
 * who aren't on it, with the sheet's first person taking over a placeholder
 * lead, and the AE as account manager when there is none. Nothing already
 * on the record is changed or removed.
 */
export function enrichProject(
  project: Project,
  sheet: SheetProject,
  people: { ids: string[]; placeholderLead: string | null; names?: ReadonlyMap<string, string>; accountManager?: string | null },
): Enrichment | null {
  const patch: Patch = {};
  const changes: FieldChange[] = [];

  for (const field of LINK_FIELDS) {
    const current: Link[] = project[field];
    const added = sheet.links[field].filter((link) => !current.some((existing) => existing.url === link.url));
    if (added.length === 0) continue;
    patch[field] = [...current, ...added];
    changes.push({
      field,
      detail: added.map((link) => `${link.label}: ${link.url}`).join(", "),
    });
  }

  for (const [field, value] of Object.entries(storyFields(sheet)) as [StoryField, string][]) {
    if (project[field]) continue;
    patch[field] = value;
    changes.push({ field, detail: preview(value) });
  }

  let lead = project.lead_designer;
  if (people.placeholderLead && lead === people.placeholderLead && people.ids[0]) {
    lead = people.ids[0];
    patch.lead_designer = lead;
    changes.push({
      field: "lead_designer",
      detail: `${people.names?.get(lead) ?? lead}, in place of the import placeholder`,
    });
  }
  const added = people.ids.filter((id) => id !== lead && !project.designers.includes(id));
  if (added.length > 0) {
    patch.designers = [...project.designers.filter((id) => id !== lead), ...added];
    changes.push({ field: "designers", detail: `added ${added.map((id) => people.names?.get(id) ?? id).join(", ")}` });
  }

  if (people.accountManager && !project.account_manager) {
    patch.account_manager = people.accountManager;
    changes.push({ field: "account_manager", detail: people.names?.get(people.accountManager) ?? people.accountManager.replace(/^dry-run:/, "") });
  }

  return changes.length > 0
    ? {
        input: { ...toInput(project), ...patch },
        updated: { ...project, ...patch },
        changes,
      }
    : null;
}
