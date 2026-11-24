import type { Project } from "@/schemas/project";
import type { LibraryEntry } from "./match";

/** A library entry for the preview's unit tests: a delivered web app with only the fields a test sets. */
export function libraryEntry(
  fields: Partial<Project> & Pick<Project, "name" | "slug" | "industry">,
  extra: { people?: string[]; lead?: string; leadLeft?: boolean } = {},
): LibraryEntry {
  const project = {
    status: "delivered",
    nda: false,
    product_types: ["web_app"],
    services: [],
    ai_features: [],
    flows: [],
    business_model: [],
    personas: [],
    designers: [],
    team: [],
    milestones: [],
    figma_files: [],
    prototype_url: [],
    live_url: [],
    case_study_url: [],
    drive_folder: [],
    visuals: [],
    metrics: [],
    summary: "A project.",
    lead_designer: "64b7f0c2a1b2c3d4e5f60718",
    id: "64b7f0c2a1b2c3d4e5f60720",
    project_nature: "client",
    review_status: "approved",
    source: "mock",
    updated_by: "system:seed",
    updated_at: new Date(),
    ...fields,
  } satisfies Project;
  return { project, people: extra.people ?? [], ...(extra.lead && { lead: extra.lead }), ...(extra.leadLeft && { leadLeft: true }) };
}
