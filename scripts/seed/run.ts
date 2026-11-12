import { projectInputSchema } from "@/schemas/project";
import { personInputSchema } from "@/schemas/person";
import { migrateDb } from "@/server/db/client";
import type { Logger } from "@/server/logger";
import { savePerson } from "@/server/services/people";
import { saveProject } from "@/server/services/projects";
import { SEED_PEOPLE, SEED_PROJECTS, type SeedProject } from "./data";
import { seedVisuals } from "./visuals";

const ACTOR = "system:seed";
// Stands in for real ids during a dry run, when people haven't been saved.
const PLACEHOLDER_ID = "000000000000000000000000";

export interface SeedSummary {
  people: number;
  projects: number;
  /**
   * Designed screens added this run (scripts/seed/screens), or on a dry run
   * the screens a fresh database would get; 0 when they weren't asked for.
   */
  visuals: number;
  dryRun: boolean;
}

export interface SeedOptions {
  dryRun: boolean;
  log: Logger;
  /**
   * Also store each project's designed screens as its visuals. Off by default,
   * so tests, evals and e2e keep seeding projects without screenshots.
   */
  visuals?: boolean;
}

export class SeedError extends Error {
  constructor(message: string, readonly details: unknown) {
    super(message);
    this.name = "SeedError";
  }
}

function resolvePeople(project: SeedProject, idFor: (slug: string) => string) {
  return {
    ...project,
    lead_designer: idFor(project.lead_designer),
    designers: (project.designers ?? []).map(idFor),
    account_manager: project.account_manager && idFor(project.account_manager),
    team: (project.team ?? []).map((member) => ({ person: idFor(member.person), role: member.role })),
  };
}

async function validateOnly(log: Logger, visuals: boolean): Promise<SeedSummary> {
  const knownSlugs = new Set(SEED_PEOPLE.map((person) => person.slug));
  for (const person of SEED_PEOPLE) personInputSchema.parse(person);
  for (const project of SEED_PROJECTS) {
    const resolved = resolvePeople(project, (slug) => {
      if (!knownSlugs.has(slug)) throw new SeedError(`unknown person "${slug}"`, { project: project.slug });
      return PLACEHOLDER_ID;
    });
    projectInputSchema.parse(resolved);
  }
  const screens = visuals ? await seedVisuals({ dryRun: true, log, actor: ACTOR }) : 0;
  log.info("dry run: seed data is valid, nothing written", { people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length, visuals: screens });
  return { people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length, visuals: screens, dryRun: true };
}

/** Upserts every seed record by slug, so running it again changes nothing new. */
export async function seedDatabase({ dryRun, log, visuals = false }: SeedOptions): Promise<SeedSummary> {
  if (dryRun) return validateOnly(log, visuals);

  // Tables first, so seeding a brand-new database just works.
  await migrateDb();

  const idBySlug = new Map<string, string>();
  for (const input of SEED_PEOPLE) {
    const result = await savePerson(input, ACTOR);
    if (!result.ok) throw new SeedError(`person "${input.slug}" is invalid`, result.error);
    idBySlug.set(result.value.slug, result.value.id);
  }

  for (const project of SEED_PROJECTS) {
    const input = resolvePeople(project, (slug) => {
      const id = idBySlug.get(slug);
      if (!id) throw new SeedError(`unknown person "${slug}"`, { project: project.slug });
      return id;
    });
    const result = await saveProject(input, { actor: ACTOR, reviewStatus: "approved", source: "mock" });
    if (!result.ok) throw new SeedError(`project "${project.slug}" was not saved`, result.error);
  }

  const addedVisuals = visuals ? await seedVisuals({ dryRun: false, log, actor: ACTOR }) : 0;

  log.info("seeded", { people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length, visuals: addedVisuals });
  return { people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length, visuals: addedVisuals, dryRun: false };
}
