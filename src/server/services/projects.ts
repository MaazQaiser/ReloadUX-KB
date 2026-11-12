import "server-only";
import { getCompleteness, type Completeness } from "@/lib/completeness";
import { buildSearchText } from "@/lib/search-text";
import { logger } from "@/server/logger";
import { indexProject } from "@/server/services/project-index";
import { getTagCatalog, unknownTags } from "@/server/services/tags";
import { err, ok, toValidationIssues, type Result, type ValidationIssue } from "@/lib/result";
import type { Actor } from "@/schemas/common";
import type { Person } from "@/schemas/person";
import { projectInputSchema, type Project, type ProjectFields, type ProjectInput } from "@/schemas/project";
import type { Pagination, ProjectFilters } from "@/schemas/project-filters";
import type { ProjectSource, ReviewStatus, TeamRole } from "@/schemas/tags";
import { findPeopleByIds, listPeople } from "@/server/repositories/people";
import { findCoverVisuals } from "@/server/repositories/visuals";
import { getImageStore } from "@/server/storage";
import {
  findProjectBySlug,
  insertProject,
  listAllMatchingProjects,
  listAllVisibleProjects,
  listDeliveryYears,
  listProjects,
  softDeleteProjectById,
  updateProjectById,
  upsertProjectBySlug,
} from "@/server/repositories/projects";

export type SaveProjectError =
  | { kind: "invalid"; issues: ValidationIssue[] }
  | { kind: "unknown_people"; ids: string[] };

/** search_text is written with the record; chunks and embeddings follow straight after (SPEC: one save path). */
async function afterSave(project: Project): Promise<Project> {
  await indexProject(project, await getTagCatalog());
  return project;
}

interface PreparedProject {
  fields: ProjectFields;
  searchText: string;
}

/** Everyone a project points at, each once: lead, designers, account manager and team. */
function referencedPeople(project: Pick<Project, "lead_designer" | "designers" | "account_manager" | "team">): string[] {
  return [
    ...new Set([
      project.lead_designer,
      ...project.designers,
      ...(project.account_manager ? [project.account_manager] : []),
      ...project.team.map((member) => member.person),
    ]),
  ];
}

/**
 * Validation, the people check and search_text: the steps every save shares,
 * whichever entry point (form, admin chat, import, seed) it comes from.
 * Chunks and embeddings join here in phase 2e.
 */
async function prepareProject(input: ProjectInput): Promise<Result<PreparedProject, SaveProjectError>> {
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) return err({ kind: "invalid", issues: toValidationIssues(parsed.error) });

  const referenced = referencedPeople(parsed.data);
  const catalog = await getTagCatalog();
  const unknownTagValues = unknownTags(catalog, {
    industry: [parsed.data.industry],
    product_types: parsed.data.product_types,
    services: parsed.data.services,
    ai_features: parsed.data.ai_features,
    flows: parsed.data.flows,
    business_model: parsed.data.business_model,
  });
  const tagIssues = Object.entries(unknownTagValues).map(([list, keys]) => ({ path: list, message: `not a known value: ${keys.join(", ")}` }));
  if (tagIssues.length > 0) return err({ kind: "invalid", issues: tagIssues });

  const people = await findPeopleByIds(referenced);
  const found = new Set(people.map((person) => person.id));
  const unknown = referenced.filter((id) => !found.has(id));
  if (unknown.length > 0) return err({ kind: "unknown_people", ids: unknown });

  return ok({ fields: parsed.data, searchText: buildSearchText(parsed.data, people.map((person) => person.name), catalog) });
}

/** Create-or-update by slug, for seeds and imports that must be safe to re-run. */
export async function saveProject(
  input: ProjectInput,
  options: {
    actor: Actor;
    reviewStatus: ReviewStatus;
    /** Defaults to mock (seed / form). Notion import passes notion. */
    source?: ProjectSource;
    notionPageId?: string | null;
  },
): Promise<Result<Project, SaveProjectError>> {
  const prepared = await prepareProject(input);
  if (!prepared.ok) return prepared;
  const { source = "mock", notionPageId = null, ...rest } = options;
  return ok(
    await afterSave(
      await upsertProjectBySlug(prepared.value.fields, {
        ...rest,
        source,
        notionPageId,
        searchText: prepared.value.searchText,
      }),
    ),
  );
}

export type CreateProjectError = SaveProjectError | { kind: "slug_taken"; slug: string };

/** A new project from the form. An editor saving it is the approval, so it goes live. */
export async function createProject(input: ProjectInput, actor: Actor): Promise<Result<Project, CreateProjectError>> {
  const prepared = await prepareProject(input);
  if (!prepared.ok) return prepared;

  const { fields, searchText } = prepared.value;
  const created = await insertProject(fields, { actor, reviewStatus: "approved", searchText, source: "mock", notionPageId: null });
  return created ? ok(await afterSave(created)) : err({ kind: "slug_taken", slug: fields.slug });
}

export type UpdateProjectError = SaveProjectError | { kind: "not_found" };

/** Saves an edit. The slug is kept from the stored record whatever the input says. */
export async function updateProject(
  id: string,
  input: Omit<ProjectInput, "slug">,
  { actor, slug }: { actor: Actor; slug: string },
): Promise<Result<Project, UpdateProjectError>> {
  const prepared = await prepareProject({ ...input, slug });
  if (!prepared.ok) return prepared;

  const { fields, searchText } = prepared.value;
  // Keep provenance: editing a Notion-imported project must not turn it into mock.
  const existing = await findProjectBySlug(slug, { includeDrafts: true });
  const updated = await updateProjectById(id, fields, {
    actor,
    reviewStatus: "approved",
    searchText,
    source: existing?.source ?? "mock",
    notionPageId: existing?.notion_page_id ?? null,
  });
  return updated ? ok(await afterSave(updated)) : err({ kind: "not_found" });
}

/** A project for the edit form, drafts included. */
export async function getProjectForEdit(slug: string): Promise<Project | null> {
  return findProjectBySlug(slug, { includeDrafts: true });
}

export interface ProjectPeople {
  /** null when the referenced person no longer exists: show "not recorded". */
  lead_designer: Person | null;
  designers: Person[];
  account_manager: Person | null;
  /** In form order; members whose person no longer exists are left out. */
  team: { role: TeamRole; person: Person }[];
}

export interface ProjectDetail {
  project: Project;
  people: ProjectPeople;
  completeness: Completeness;
}

export async function getProjectDetail(slug: string): Promise<ProjectDetail | null> {
  const project = await findProjectBySlug(slug);
  if (!project) return null;

  const byId = new Map((await findPeopleByIds(referencedPeople(project))).map((person) => [person.id, person]));

  return {
    project,
    people: {
      lead_designer: byId.get(project.lead_designer) ?? null,
      designers: project.designers.flatMap((id) => byId.get(id) ?? []),
      account_manager: (project.account_manager && byId.get(project.account_manager)) || null,
      team: project.team.flatMap(({ role, person }) => {
        const found = byId.get(person);
        return found ? [{ role, person: found }] : [];
      }),
    },
    completeness: getCompleteness(project),
  };
}

export interface ProjectGridItem {
  project: Project;
  leadDesigner: Person | null;
  completeness: Completeness;
  /** The cover screen, through the auth-checked file route; null when none is picked. */
  coverUrl: string | null;
}

export interface ProjectGridPage {
  items: ProjectGridItem[];
  total: number;
  page: number;
  pageCount: number;
}

/** Least complete first sorts in memory: completeness is computed, not stored. */
async function listGridProjects(filters: ProjectFilters, { page, page_size }: Pagination) {
  if (filters.sort !== "least_complete") return listProjects(filters, { page, page_size });
  const all = (await listAllMatchingProjects(filters))
    .map((project) => ({ project, score: getCompleteness(project).score }))
    // Stable sort, so equal scores keep the repository's name order.
    .sort((a, b) => a.score - b.score);
  return { items: all.slice((page - 1) * page_size, page * page_size).map(({ project }) => project), total: all.length };
}

export async function listProjectsForGrid(filters: ProjectFilters, pagination: Pagination): Promise<ProjectGridPage> {
  const { items, total } = await listGridProjects(filters, pagination);
  // One lookup each for the page's leads and covers, however many cards there are.
  const [leads, covers] = await Promise.all([
    findPeopleByIds([...new Set(items.map((item) => item.lead_designer))]),
    findCoverVisuals(items.map((item) => item.id)),
  ]);
  const byId = new Map(leads.map((person) => [person.id, person]));

  return {
    items: items.map((project) => {
      const cover = covers.get(project.id);
      return {
        project,
        leadDesigner: byId.get(project.lead_designer) ?? null,
        completeness: getCompleteness(project),
        coverUrl: cover ? getImageStore().url(cover.image_key) : null,
      };
    }),
    total,
    page: pagination.page,
    pageCount: Math.max(1, Math.ceil(total / pagination.page_size)),
  };
}

export type DeleteProjectError = { kind: "not_found" } | { kind: "name_mismatch" };

/**
 * Soft-deletes a project (drafts too). The typed name is the confirmation step,
 * checked here rather than only in the dialog, so a stray request can't delete.
 */
export async function deleteProject(
  slug: string,
  typedName: string,
  actor: Actor,
): Promise<Result<Project, DeleteProjectError>> {
  const project = await findProjectBySlug(slug, { includeDrafts: true });
  if (!project) return err({ kind: "not_found" });
  if (typedName.trim() !== project.name) return err({ kind: "name_mismatch" });

  const deleted = await softDeleteProjectById(project.id, actor);
  if (!deleted) return err({ kind: "not_found" });
  logger.info("project soft-deleted", { projectId: project.id, slug, actor });
  return ok(deleted);
}

export interface GridFilterOptions {
  /** Includes inactive designers: past projects should stay findable by who led them. */
  designers: Person[];
  years: number[];
}

export async function getGridFilterOptions(): Promise<GridFilterOptions> {
  const [designers, years] = await Promise.all([listPeople({ role: "designer" }), listDeliveryYears()]);
  return { designers, years };
}

/** Name and slug of every live project, for pickers such as verified answers. */
export async function listProjectOptions(): Promise<{ slug: string; name: string }[]> {
  return (await listAllVisibleProjects())
    .map(({ slug, name }) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
