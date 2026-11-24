import { describe, expect, it } from "vitest";
import type { Project } from "@/schemas/project";
import { enrichProject, storyFields } from "./enrich";
import { findPersonMatches, matchKey, matchPerson, matchProject, similarity } from "./matching";
import { isEmptyProject, splitPeople, toSheetProject } from "./sheet-project";
import { readCell, type SheetRecord } from "./workbook";

const record = (cells: Record<string, string | { text: string; urls: string[] }>, row = 7): SheetRecord => ({
  tab: "2022-2026",
  row,
  cells: Object.fromEntries(Object.entries(cells).map(([key, value]) => [key, typeof value === "string" ? { text: value, urls: [] } : value])),
});

const LONG = "The onboarding asked for twelve fields before showing any value to new users.";

describe("readCell", () => {
  it("keeps the link behind a hyperlink cell and links typed into text", () => {
    expect(readCell({ text: "Here ", hyperlink: "https://figma.com/file/a" })).toEqual({ text: "Here", urls: ["https://figma.com/file/a"] });
    expect(readCell("see https://miro.com/app/board/x and more").urls).toEqual(["https://miro.com/app/board/x"]);
    expect(readCell({ formula: "COUNTIF()", result: 49 }).text).toBe("49");
    expect(readCell({ richText: [{ text: "Dribble " }, { text: "Links" }] }).text).toBe("Dribble Links");
    expect(readCell(null)).toEqual({ text: "", urls: [] });
  });
});

describe("splitPeople", () => {
  it("reads brackets, commas and slashes as separate people", () => {
    expect(splitPeople("Shahamir ( Aqsa)")).toEqual(["Shahamir", "Aqsa"]);
    expect(splitPeople("Ahmadullah, Ahsan / Talha & Uswa")).toEqual(["Ahmadullah", "Ahsan", "Talha", "Uswa"]);
    expect(splitPeople("Fatima / mobile app")).toEqual(["Fatima"]);
    expect(splitPeople(undefined)).toEqual([]);
  });
});

describe("toSheetProject", () => {
  it("takes story text, links and people, ignoring placeholders", () => {
    const project = toSheetProject(
      record({
        "Project Name": " Comet ",
        "Resource who worked on Project": "Talha",
        "Problem Statement/Challenges": LONG,
        Results: "done",
        "Figma Project Link": { text: "Here", urls: ["https://www.figma.com/file/abc"] },
        "Mockup Links": { text: "Here", urls: ["https://drive.google.com/drive/folders/x"] },
        "Dribble Links": { text: "Here", urls: ["not a url"] },
        "Web App": "Yes",
        Mobile: "No",
      }),
    );
    expect(project).toMatchObject({ name: "Comet", people: ["Talha"], story: { challenge: LONG, results: undefined }, facts: { "We built": "Web App" } });
    expect(project?.links.figma_files).toEqual([{ label: "Figma project", url: "https://www.figma.com/file/abc" }]);
    expect(project?.links.drive_folder).toEqual([{ label: "Portfolio mockups", url: "https://drive.google.com/drive/folders/x" }]);
    expect(project?.links.case_study_url).toEqual([]);
  });

  it("fills gaps from the designer's form answer", () => {
    const form = record({ "Project Name": "Comet", "Our Approach (Process)": LONG }, 3);
    expect(toSheetProject(record({ "Project Name": "Comet" }), form)?.story.approach).toBe(LONG);
  });

  it("marks rows with only a name as empty", () => {
    const heading = toSheetProject(record({ "Project Name": "Others" }));
    expect(heading && isEmptyProject(heading)).toBe(true);
    expect(toSheetProject(record({ Results: LONG }))).toBeNull();
  });
});

describe("matchProject", () => {
  const projects = [
    { slug: "cb-all-good-people", name: "CB - All Good People" },
    { slug: "lighthouse-psav", name: "Lighthouse (PSAV)" },
    { slug: "excheqr", name: "Excheqr" },
    { slug: "signal-set", name: "Signal SET" },
    { slug: "signal-lots", name: "SIGNAL LOTS" },
  ];

  it("matches names that differ only in case, punctuation or a CB tag", () => {
    expect(matchKey("All good People - CB")).toBe(matchKey("CB - All Good People"));
    expect(matchProject("All good People - CB", projects, {})).toEqual({ kind: "existing", slug: "cb-all-good-people", how: "name" });
    expect(matchProject("Lighthouse", projects, {})).toMatchObject({ kind: "existing", slug: "lighthouse-psav" });
  });

  it("leaves near names to a person, with candidates", () => {
    const match = matchProject("Exchequer", projects, {});
    expect(match).toEqual({ kind: "unsure", candidates: ["excheqr"] });
    expect(similarity("excheqr", "exchequer")).toBeGreaterThan(0.6);
  });

  it("follows decisions, and refuses a decision naming an unknown slug", () => {
    expect(matchProject("Exchequer", projects, { Exchequer: "excheqr" })).toEqual({ kind: "existing", slug: "excheqr", how: "decision" });
    expect(matchProject("Simpla", projects, { Simpla: "new" })).toEqual({ kind: "new" });
    expect(matchProject("Whips", projects, { Whips: "skip" })).toEqual({ kind: "skip" });
    expect(matchProject("Simpla", projects, { Simpla: "no-such-project" })).toEqual({ kind: "unsure", candidates: [] });
  });
});

describe("matchPerson", () => {
  const people = [
    { id: "a", name: "Ahmad Ullah" },
    { id: "t", name: "muhammad talha" },
    { id: "s", name: "Shahmir" },
    { id: "f1", name: "Faizan Ahmad" },
    { id: "f2", name: "Faizan Ali" },
  ];

  it("matches a first name, a joined name or a near spelling to exactly one person", () => {
    expect(matchPerson("Ahmadullah", people)).toBe("a");
    expect(matchPerson("Talha", people)).toBe("t");
    expect(matchPerson("Shahamir", people)).toBe("s");
  });

  it("gives up when the name fits several people or nobody", () => {
    expect(matchPerson("Faizan", people)).toBeNull();
    expect(matchPerson("Javeria", people)).toBeNull();
  });

  it("matches partial names and one-letter slips, but not short look-alikes", () => {
    const library = [...people, { id: "h", name: "Muhammad Asif Hameed" }, { id: "m", name: "Mina Wahid" }];
    expect(matchPerson("Asif hameed", library)).toBe("h");
    expect(matchPerson("Shahmir haider", library)).toBe("s");
    expect(matchPerson("Shhamir", library)).toBe("s");
    expect(matchPerson("Amina", library)).toBeNull();
    expect(findPersonMatches("Faizan", library)).toEqual(["f1", "f2"]);
  });
});

describe("enrichProject", () => {
  const ID = { placeholder: "a".repeat(24), d1: "b".repeat(24), lead: "c".repeat(24), real: "d".repeat(24), new: "e".repeat(24), p1: "f".repeat(24) };
  const project = {
    id: ID.p1,
    slug: "comet",
    name: "Comet",
    industry: "other",
    status: "delivered",
    project_nature: "client",
    nda: true,
    product_types: ["web_app"],
    services: [],
    ai_features: [],
    flows: [],
    business_model: [],
    personas: [],
    lead_designer: ID.placeholder,
    designers: [ID.d1],
    team: [],
    milestones: [],
    figma_files: [{ label: "Design", url: "https://www.figma.com/file/abc" }],
    prototype_url: [],
    live_url: [],
    case_study_url: [],
    drive_folder: [],
    visuals: [],
    summary: "A tracking dashboard.",
    outcomes: "Shipped to 40 plants.",
    metrics: [],
    review_status: "approved",
    source: "notion",
    updated_by: "system:notion-import",
    updated_at: new Date("2026-11-16T00:00:00Z"),
  } satisfies Project;

  const sheet = toSheetProject(
    record({
      "Project Name": "Comet",
      "Problem Statement/Challenges": LONG,
      "Our Approach": "Interviews with plant managers, then a new information architecture.",
      Solution: "A single live map of every tracked shipment with alerts.",
      Results: "Cut support tickets by a third within the first quarter.",
      "Figma Project Link": { text: "Here", urls: ["https://www.figma.com/file/abc"] },
      "Mockup Links": { text: "Here", urls: ["https://www.figma.com/design/mock"] },
    }),
  );
  if (!sheet) throw new Error("expected a sheet project");

  it("fills empty fields and new links, leaving what's there alone", () => {
    const result = enrichProject(project, sheet, { ids: [ID.lead, ID.d1], placeholderLead: ID.placeholder });
    expect(result?.updated).toMatchObject({
      challenge: LONG,
      what_we_did: `${storyFields(sheet).what_we_did}`,
      outcomes: "Shipped to 40 plants.",
      lead_designer: ID.lead,
      designers: [ID.d1],
    });
    expect(result?.updated.figma_files).toEqual([project.figma_files[0], { label: "Portfolio mockups", url: "https://www.figma.com/design/mock" }]);
    expect(result?.changes.map((change) => change.field)).toEqual(["figma_files", "challenge", "what_we_did", "lead_designer"]);
    expect(result?.updated.challenge).toBe(LONG);
  });

  it("doesn't replace a real lead, only adds designers", () => {
    const result = enrichProject({ ...project, lead_designer: ID.real }, sheet, { ids: [ID.new], placeholderLead: null });
    expect(result?.updated).toMatchObject({ lead_designer: ID.real, designers: [ID.d1, ID.new] });
  });

  it("sets the AE as account manager only when there is none", () => {
    const am = "9".repeat(24);
    expect(enrichProject(project, sheet, { ids: [], placeholderLead: null, accountManager: am })?.updated.account_manager).toBe(am);
    const managed = { ...project, account_manager: ID.real };
    expect(enrichProject(managed, sheet, { ids: [], placeholderLead: null, accountManager: am })?.updated.account_manager).toBe(ID.real);
  });

  it("has nothing to do once the record already has it all", () => {
    const first = enrichProject(project, sheet, { ids: [], placeholderLead: null });
    if (!first) throw new Error("expected changes");
    expect(enrichProject(first.updated, sheet, { ids: [], placeholderLead: null })).toBeNull();
  });
});
