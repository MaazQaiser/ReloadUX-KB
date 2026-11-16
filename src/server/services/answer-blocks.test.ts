import { describe, expect, it } from "vitest";
import { answerBlockSchema } from "@/schemas/answer-blocks";
import type { ProjectBrief } from "./project-brief";
import {
  briefBlock,
  clip,
  closestMatchBlock,
  deliverablesBlock,
  linksBlock,
  notRecordedBlock,
  scopeBlock,
  teamBlock,
  visualsBlock,
} from "./answer-blocks";

const brief: ProjectBrief = {
  slug: "fluentry",
  name: "Fluentry",
  client_name: "Fluentry GmbH (fictional)",
  country: "Germany",
  nda: true,
  source: "mock",
  industry: "education",
  status: "delivered",
  year: 2025,
  product_types: ["cross-platform app"],
  services: ["branding", "UX/UI design"],
  tag_links: {
    "cross-platform app": { label: "Site", url: "https://example.com/live", kind: "Live" },
    branding: { label: "Brand", url: "https://example.com/figma/brand", kind: "Figma" },
  },
  ai_features: [],
  flows: ["onboarding", "messaging"],
  business_model: ["B2B2C"],
  personas: ["Employee practising for meetings"],
  summary: "A speaking-practice app for working adults.",
  challenge: "People stopped after the first week.",
  what_we_did: "Created the brand and designed the app.",
  outcomes: "Retention doubled.",
  testimonial: "Our staff actually open it.",
  metrics: [{ label: "Week-four retention", value: "+118%" }],
  public_summary: "A speaking-practice app that employers offer their staff.",
  lead_designer: "Hamza Tariq",
  designers: ["Sara Malik"],
  account_manager: undefined,
  team: [
    { role: "Delivery lead", people: ["Usman Raza"] },
    { role: "Mobile developer", people: ["Hira Shah"] },
  ],
  delivered_to: "Jonas Weber, VP Product",
  start_date: new Date("2025-07-07"),
  delivery_date: new Date("2025-12-12"),
  duration_weeks: 23,
  milestones: [],
  links: [
    { group: "Figma", link: { label: "Brand", url: "https://example.com/figma/brand" } },
    { group: "Figma", link: { label: "App", url: "https://example.com/figma/app" } },
    { group: "Live", link: { label: "Site", url: "https://example.com/live" } },
  ],
  screens: [],
  screens_total: 0,
  missing: ["account manager", "visuals"],
  completeness: { score: 90, filled: 24, total: 27, missing: [] },
};

describe("clip", () => {
  it("leaves short text alone and cuts long text at a sentence end", () => {
    expect(clip("Short.")).toBe("Short.");
    const long = `${"A sentence that runs on. ".repeat(10)}Tail`;
    const clipped = clip(long, 120);
    expect(clipped.length).toBeLessThanOrEqual(120);
    expect(clipped.endsWith(".")).toBe(true);
  });
});

describe("briefBlock", () => {
  it("shows the internal record with facts, metrics and the testimonial", () => {
    const block = briefBlock(brief);
    expect(block).toMatchObject({
      client: "Fluentry GmbH (fictional)",
      meta: ["education", "delivered", "2025"],
      nda: true,
      client_safe: false,
      summary: "A speaking-practice app for working adults.",
      testimonial: "Our staff actually open it.",
    });
    expect(block?.facts.map((fact) => fact.label)).toEqual(["Type", "Country", "Started", "Delivered", "Duration"]);
  });

  it("swaps in the public summary and hides the client for client-safe text", () => {
    const block = briefBlock(brief, { clientSafe: true });
    expect(block).toMatchObject({ client: null, client_safe: true, summary: brief.public_summary, metrics: [], testimonial: null });
    expect(block?.facts.map((fact) => fact.label)).not.toContain("Country");
    expect(briefBlock({ ...brief, public_summary: undefined }, { clientSafe: true })).toBeNull();
  });
});

describe("teamBlock", () => {
  it("lists design roles first, then the team, and the client contact", () => {
    expect(teamBlock(brief)).toEqual({
      kind: "team",
      slug: "fluentry",
      name: "Fluentry",
      members: [
        { role: "Lead designer", people: ["Hamza Tariq"] },
        { role: "Designers", people: ["Sara Malik"] },
        { role: "Delivery lead", people: ["Usman Raza"] },
        { role: "Mobile developer", people: ["Hira Shah"] },
      ],
      client_contact: "Jonas Weber, VP Product",
    });
  });
});

describe("linksBlock", () => {
  it("groups links in record order and returns null when there are none", () => {
    expect(linksBlock(brief)?.groups.map(({ group, links }) => [group, links.length])).toEqual([
      ["Figma", 2],
      ["Live", 1],
    ]);
    expect(linksBlock({ ...brief, links: [] })).toBeNull();
  });
});

describe("notRecordedBlock and closestMatchBlock", () => {
  it("return null when there is nothing to report", () => {
    expect(notRecordedBlock({ ...brief, missing: [] }, { logged: false })).toBeNull();
    expect(closestMatchBlock(brief, { covers: ["gaming"], missing: [] })).toBeNull();
  });
});

describe("deliverablesBlock", () => {
  it("gives each tag the work it opens, and leaves the rest plain", () => {
    expect(deliverablesBlock(brief).groups).toEqual([
      { label: "What we made", values: [{ label: "cross-platform app", link: { label: "Site", url: "https://example.com/live", kind: "Live" } }] },
      {
        label: "Services",
        values: [
          { label: "branding", link: { label: "Brand", url: "https://example.com/figma/brand", kind: "Figma" } },
          { label: "UX/UI design", link: null },
        ],
      },
    ]);
  });
});

describe("every builder", () => {
  it("produces blocks that pass the schema", () => {
    const blocks = [
      briefBlock(brief),
      briefBlock(brief, { clientSafe: true }),
      scopeBlock(brief),
      deliverablesBlock(brief),
      teamBlock(brief),
      linksBlock(brief),
      visualsBlock(brief),
      notRecordedBlock(brief, { logged: true }),
      closestMatchBlock(brief, { covers: ["education"], missing: ["VR"] }),
    ];
    for (const block of blocks) expect(answerBlockSchema.safeParse(block).success).toBe(true);
  });
});
