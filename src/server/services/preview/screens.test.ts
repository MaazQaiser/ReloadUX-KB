import { describe, expect, it } from "vitest";
import { builtInCatalog } from "@/lib/tag-catalog";
import { answerBlockSchema } from "@/schemas/answer-blocks";
import type { Project } from "@/schemas/project";
import type { Flow } from "@/schemas/tags";
import { readCriteria, type LibraryEntry } from "./match";
import { matchScreens, SCREEN_LIMIT, screensReply, type LibraryScreen } from "./screens";

const catalog = builtInCatalog();

function entry(fields: Partial<Project> & Pick<Project, "name" | "slug" | "industry">): LibraryEntry {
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
  return { project, people: [] };
}

const library = [
  entry({ name: "Calmly Care", slug: "calmly-care", industry: "healthcare", nda: true, flows: ["onboarding", "booking"], delivery_date: new Date("2025-03-01") }),
  entry({ name: "Ledgerly", slug: "ledgerly", industry: "fintech", flows: ["onboarding"], delivery_date: new Date("2025-06-01") }),
  entry({ name: "Questline", slug: "questline", industry: "gaming", flows: [], delivery_date: new Date("2024-01-01") }),
  entry({ name: "Brightpath", slug: "brightpath", industry: "education", flows: ["onboarding"], delivery_date: new Date("2025-09-01") }),
];

let id = 0;
function screen(slug: string, name: string, flow?: Flow, caption?: string, isCover = false): LibraryScreen {
  id += 1;
  return { url: `/api/files/projects/${slug}/${id}.jpg`, project: { slug, name }, is_cover: isCover, ...(flow && { flow }), ...(caption && { caption }) };
}

const screens = [
  screen("calmly-care", "Calmly Care", "booking", "Booking a session"),
  screen("calmly-care", "Calmly Care", "onboarding", "Choosing health goals", true),
  screen("ledgerly", "Ledgerly", "onboarding", "Setting up a budget in a chat", true),
  screen("ledgerly", "Ledgerly", undefined, "Spending dashboard"),
  screen("questline", "Questline", undefined, "Brand board", true),
  screen("brightpath", "Brightpath", undefined, "Welcome tour", true),
  screen("draft-project", "Draft", "onboarding"),
];

const criteriaOf = (question: string) => readCriteria(question, catalog, library).criteria;

describe("matchScreens", () => {
  it("matches the flow on the screen itself, and the rest on its project", () => {
    const found = matchScreens(screens, library, criteriaOf("Show me onboarding screens from healthcare apps"));
    expect(found.map((item) => item.caption)).toEqual(["Choosing health goals"]);
  });

  it("uses the project's flows only for a project with no tagged screens, newest project first", () => {
    const found = matchScreens(screens, library, criteriaOf("Show me onboarding screens"));
    // Ledgerly's untagged dashboard isn't assumed to be onboarding: its other screen is tagged.
    expect(found.map((item) => item.caption)).toEqual(["Welcome tour", "Setting up a budget in a chat", "Choosing health goals"]);
  });

  it("lets a loose word match a caption, and leaves out projects not in the library", () => {
    expect(matchScreens(screens, library, criteriaOf("Show me screens with a brand board")).map((item) => item.caption)).toEqual(["Brand board"]);
    expect(matchScreens(screens, library, []).some((item) => item.project.slug === "draft-project")).toBe(false);
  });
});

describe("screensReply", () => {
  const route = (question: string) => ({ ...readCriteria(question, catalog, library) });

  it("shows the grid with each screen's project, flow and NDA mark, and links to the visual library", () => {
    const question = "Show me onboarding screens";
    const reply = screensReply(matchScreens(screens, library, criteriaOf(question)), route(question), library, catalog);
    const [grid, followUps] = reply.blocks;

    expect(grid && answerBlockSchema.safeParse(grid).success).toBe(true);
    expect(grid).toMatchObject({
      kind: "screens",
      total: 3,
      see_all: { label: "See all onboarding screens in the visual library", href: "/projects/visuals?flow=onboarding" },
    });
    expect(grid?.kind === "screens" && grid.items.map((item) => [item.name, item.flow ?? null, item.nda])).toEqual([
      ["Brightpath", null, false],
      ["Ledgerly", "onboarding", false],
      ["Calmly Care", "onboarding", true],
    ]);
    expect(followUps).toMatchObject({ kind: "follow_ups" });
    expect(reply.records.map((record) => record.slug)).toEqual(["brightpath", "ledgerly", "calmly-care"]);
    expect(reply.text).toBe(
      [
        "**3 onboarding screens**, from Brightpath, Ledgerly and Calmly Care.",
        "",
        "**Worth knowing.** Calmly Care is under NDA, so keep its screens inside the team.",
        "",
        "Click any screen to see it full size.",
      ].join("\n"),
    );
  });

  it("shows at most a grid's worth, and says when nothing matches", () => {
    const many = Array.from({ length: 12 }, (_, index) => screen("ledgerly", "Ledgerly", "onboarding", `Step ${index + 1}`));
    const full = screensReply(many, route("Show me onboarding screens"), library, catalog);
    expect(full.blocks[0]?.kind === "screens" && full.blocks[0].items).toHaveLength(SCREEN_LIMIT);

    const none = screensReply([], route("Show me checkout screens from healthcare apps"), library, catalog);
    expect(none.text).toBe("**No checkout screens from healthcare projects yet.** The projects may match even though no screens are uploaded.");
    expect(none.blocks.map((block) => block.kind)).toEqual(["search_scope", "follow_ups"]);
  });
});
