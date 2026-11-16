import { describe, expect, it } from "vitest";
import type { ProjectBrief } from "@/server/services/project-brief";
import type { Section } from "./intent";
import { headline, projectText, whoToAsk } from "./story";

const admitly: ProjectBrief = {
  slug: "admitly",
  name: "Admitly",
  client_name: "Northgate University (fictional)",
  country: "United Kingdom",
  nda: false,
  source: "mock",
  industry: "education",
  status: "delivered",
  year: 2025,
  product_types: ["web app", "dashboard"],
  services: ["research", "UX/UI design", "prototyping", "usability testing", "front-end code", "dev handoff"],
  tag_links: {},
  ai_features: [],
  flows: ["signup", "onboarding", "dashboard", "messaging"],
  business_model: ["B2B2C"],
  personas: ["International applicant", "Admissions officer"],
  summary: "A university admissions platform where applicants track their application and officers review files in one dashboard.",
  challenge: "Applicants emailed the admissions office for status updates, and officers reviewed files across several spreadsheets.",
  what_we_did: "Interviewed applicants and officers, designed the portal and the dashboard.",
  outcomes: "Status emails fell sharply.",
  testimonial: "Our admissions team finally works from one screen. — Priya Nair, Director of Admissions",
  metrics: [
    { label: "fewer status emails", value: "62%" },
    { label: "less review time per file", value: "48%" },
  ],
  public_summary: "An admissions platform for a UK university.",
  lead_designer: "Sara Malik",
  designers: ["Hamza Tariq"],
  account_manager: "Zara Iqbal",
  team: [
    { role: "Delivery lead", people: ["Usman Raza"] },
    { role: "UX researcher", people: ["Rabia Anwar"] },
    { role: "QA engineer", people: ["Nida Farooq"] },
  ],
  delivered_to: "Priya Nair, Director of Admissions",
  start_date: new Date("2025-01-13"),
  delivery_date: new Date("2025-06-27"),
  duration_weeks: 24,
  milestones: [],
  links: [
    { group: "Figma", link: { label: "Portal", url: "https://example.com/figma/portal" } },
    { group: "Figma", link: { label: "Dashboard", url: "https://example.com/figma/dashboard" } },
    { group: "Case study", link: { label: "Case study", url: "https://example.com/work" } },
  ],
  screens: [],
  screens_total: 3,
  missing: [],
  completeness: { score: 90, filled: 24, total: 27, missing: [] },
};

// Tags and a one-line summary only, like Casebook in the seed.
const casebook: ProjectBrief = {
  ...admitly,
  slug: "casebook",
  name: "Casebook",
  client_name: "Casebook Legal (fictional)",
  industry: "legal",
  product_types: ["dashboard", "design system"],
  services: ["UX/UI design"],
  flows: ["reporting"],
  personas: ["Associate at a law firm"],
  summary: "A case management dashboard and the design system behind it.",
  challenge: undefined,
  what_we_did: undefined,
  outcomes: undefined,
  testimonial: undefined,
  metrics: [],
  public_summary: undefined,
  lead_designer: "Ayesha Noor",
  designers: [],
  account_manager: undefined,
  team: [],
  start_date: undefined,
  delivery_date: new Date("2023-09-08"),
  duration_weeks: undefined,
  links: [],
  screens_total: 0,
};

const BUILD_BLOCKS = ["deliverables", "team", "links"] as const;
const EVERYTHING_BLOCKS = ["brief", "visuals", "scope", "deliverables", "team", "links"] as const;

describe("headline", () => {
  it("says what it is, for whom and when, in one line", () => {
    expect(headline(admitly)).toBe(
      "**Admitly**: an education web app and dashboard for Northgate University (fictional), delivered in June 2025 after 24 weeks.",
    );
    expect(headline({ ...casebook, client_name: undefined })).toBe("**Casebook**: a legal dashboard and design system, delivered in September 2023.");
  });
});

describe("projectText", () => {
  it("answers 'what did we build' with what the blocks below don't show", () => {
    const text = projectText("build", admitly, BUILD_BLOCKS);
    expect(text).toContain("**The problem.** Applicants emailed the admissions office");
    expect(text).toContain("**What we built**\n• For an international applicant and an admissions officer\n• Our part ran from research to front-end code\n• 4 flows: signup, onboarding, dashboard and messaging");
    expect(text).toContain("**What changed.** 62% fewer status emails · 48% less review time per file");
    expect(text).toContain("**Who to ask.** Sara Malik led the design, with Hamza Tariq. 6 people in all, listed below.");
    // The deliverables block shows these word for word, so the brief doesn't.
    expect(text).not.toContain(admitly.what_we_did);
    expect(text).not.toContain(admitly.outcomes);
  });

  it("leaves out the problem and the flows when the scope block shows them", () => {
    const text = projectText("build", admitly, ["deliverables", "scope"]);
    expect(text).not.toContain("The problem.");
    expect(text).not.toContain("4 flows");
  });

  it("says who to ask about what on a team answer", () => {
    expect(projectText("team", admitly, ["team"])).toBe(
      [
        "**6 people worked on Admitly**, delivered in June 2025 after 24 weeks.",
        "",
        "**Who to ask**",
        "• Design: Sara Malik, who led it, with Hamza Tariq",
        "• The client: Zara Iqbal, the account manager",
        "• Delivery: Usman Raza",
        "• Research: Rabia Anwar",
      ].join("\n"),
    );
  });

  it("points past someone who has left", () => {
    const left = { ...admitly, lead_designer: "Sara Malik (former)" };
    expect(whoToAsk(left)).toBe("Sara Malik led the design and has since left reloadux; ask Hamza Tariq instead.");
    expect(projectText("team", left, ["team"])).toContain("• Design: Sara Malik, who led it (has since left reloadux), with Hamza Tariq");
  });

  it("digests a whole project and names what's below", () => {
    const text = projectText("brief", admitly, EVERYTHING_BLOCKS);
    expect(text).toContain("**At a glance**\n• For an international applicant and an admissions officer\n• 6 people, from research to front-end code\n• 4 flows and 3 screens on file\n• Results: 62% fewer status emails and 1 more");
    expect(text.endsWith("Everything on record is below: the screens, the scope, the work, the team and the files.")).toBe(true);
  });

  it("scales a thin record down honestly, with no padding", () => {
    const text = projectText("brief", casebook, ["brief", "visuals", "scope", "deliverables", "team"]);
    expect(text).toContain("**Casebook**: a legal dashboard and design system for Casebook Legal (fictional), delivered in September 2023.");
    expect(text).toContain("• 1 person on UX/UI design");
    expect(text).toContain("**Worth knowing.** The record stops at a summary so far: no story or results yet.");
    expect(text).not.toContain("Results");
  });

  it("marks NDA work and keeps client-safe text to the public summary", () => {
    expect(projectText("team", { ...admitly, nda: true }, ["team"])).toContain("**Worth knowing.** Admitly is under NDA: share these details only inside reloadux.");
    expect(projectText("client_safe", admitly, ["brief"])).toBe(
      "**Admitly, ready to share.** The summary below leaves out the client's name and anything under NDA.\n\nRead it once before it goes into a proposal.",
    );
    expect(projectText("client_safe", casebook, [])).toBe(
      "**Casebook has no client-safe summary yet**, so there's nothing safe to share outside the team.\n\n**Who to ask.** Ayesha Noor led the design and can add one.",
    );
  });

  it("names the files and where to start, or says there are none", () => {
    expect(projectText("links", admitly, ["links"])).toBe(
      "**Admitly's files**: 2 Figma files and a case study.\n\n**Where to start.** The case study is the quickest read; the Figma files hold the designs.",
    );
    expect(projectText("links", casebook, [])).toBe("**No links are recorded for Casebook yet.**\n\n**Who to ask.** Ayesha Noor led the design.");
    expect(projectText("visuals", casebook, ["visuals"])).toContain("**No screens are uploaded for Casebook yet.**");
  });

  it("never genders anyone", () => {
    const sections: Section[] = ["build", "team", "scope", "links", "visuals", "client_safe", "brief"];
    for (const record of [admitly, casebook, { ...admitly, lead_designer: "Sara Malik (former)", nda: true }]) {
      for (const section of sections) {
        expect(projectText(section, record, EVERYTHING_BLOCKS)).not.toMatch(/\b(he|she|him|her|his|hers|himself|herself)\b/i);
      }
    }
  });
});
