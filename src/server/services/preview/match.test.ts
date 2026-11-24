import { describe, expect, it } from "vitest";
import { builtInCatalog } from "@/lib/tag-catalog";
import type { Project } from "@/schemas/project";
import { evaluate, findNamedProjects, meets, readCriteria, type LibraryEntry } from "./match";

const catalog = builtInCatalog();

function entry(fields: Partial<Project> & Pick<Project, "name" | "slug" | "industry">, people: string[] = []): LibraryEntry {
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
  return { project, people };
}

const library = [
  entry({ name: "Calmly Care", slug: "calmly-care", industry: "healthcare", ai_features: ["chatbot"], search_text: "patient app chatbot" }, ["Sara Malik"]),
  entry({ name: "Ledgerly", slug: "ledgerly", industry: "fintech", product_types: ["mobile_app_ios"], delivery_date: new Date("2025-08-22") }, ["Hamza Tariq"]),
  entry({ name: "Questline", slug: "questline", industry: "gaming", product_types: ["branding_only"], search_text: "brand identity for an indie game studio" }),
];

const labels = (question: string) => readCriteria(question, catalog, library).criteria.map((criterion) => `${criterion.kind}:${criterion.label}`);

describe("readCriteria", () => {
  it("reads tags, with plurals and everyday words, and leaves generic words out", () => {
    expect(labels("Have we built any education platforms?")).toEqual(["tag:education"]);
    expect(labels("Which fintech mobile apps have we designed?")).toEqual(["tag:fintech", "tag:mobile app"]);
    expect(labels("Show me dashboards for HR or legal teams")).toEqual(["tag:HR or legal", "tag:dashboard"]);
  });

  it("prefers the longer phrase where tags overlap", () => {
    expect(labels("Any AI onboarding flows?")).toEqual(["tag:AI onboarding"]);
  });

  it("reads people by full or first name, a delivery year, and leftover words as typed", () => {
    expect(labels("Which projects did Sara work on?")).toEqual(["person:Sara Malik"]);
    // "lead" asks for the lead designer rather than leaving a stray word.
    expect(readCriteria("Which projects did Sara lead?", catalog, library).criteria).toEqual([
      { kind: "person", name: "Sara Malik", label: "Sara Malik", lead: true },
    ]);
    expect(labels("Mobile apps delivered in 2025")).toEqual(["tag:mobile app", "year:delivered in 2025"]);
    expect(labels("Have we built a VR game?")).toEqual(["word:VR", "word:game"]);
  });

  it("doesn't count a project's own name as a criterion", () => {
    expect(labels("Who worked on Ledgerly?")).toEqual([]);
    expect(findNamedProjects("Tell me about calmly care", library).map((item) => item.project.slug)).toEqual(["calmly-care"]);
  });
});

describe("meets, for a lead question", () => {
  it("counts only the projects the person led", () => {
    const led = { ...entry({ name: "Admitly", slug: "admitly", industry: "education" }, ["Sara Malik", "Hamza Tariq"]), lead: "Sara Malik" };
    const helped = { ...entry({ name: "Fluentry", slug: "fluentry", industry: "education" }, ["Sara Malik", "Hamza Tariq"]), lead: "Hamza Tariq" };
    const sara = { kind: "person" as const, name: "Sara Malik", label: "Sara Malik" };
    expect(meets(led, { ...sara, lead: true })).toBe(true);
    expect(meets(helped, { ...sara, lead: true })).toBe(false);
    expect(meets(helped, sara)).toBe(true);
  });
});

describe("evaluate", () => {
  const run = (question: string) => evaluate(library, readCriteria(question, catalog, library).criteria);

  it("finds full matches", () => {
    expect(run("Have we done a healthcare chatbot?").full.map((item) => item.entry.project.slug)).toEqual(["calmly-care"]);
  });

  it("finds partial matches when tags match but a word doesn't", () => {
    const result = run("Have we done a healthcare app for kids?");
    expect(result.full).toEqual([]);
    expect(result.partial.map((item) => item.entry.project.slug)).toEqual(["calmly-care"]);
  });

  it("offers a closest match only when it covers at least half the question", () => {
    expect(run("Have we built a VR game?").closest?.entry.project.slug).toBe("questline");
    expect(run("What is the office wifi password?").closest).toBeNull();
  });
});
