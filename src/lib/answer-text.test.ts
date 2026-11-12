import { describe, expect, it } from "vitest";
import type { AnswerProject } from "@/schemas/answer";
import { answerAsText, ndaProjectsIn } from "./answer-text";

const admitly: AnswerProject = {
  slug: "admitly",
  name: "Admitly",
  industry: "education",
  product_types: ["web_app"],
  why: "education",
  links: [{ label: "Applicant portal", url: "https://example.com/figma/admitly" }],
  client_name: "Northgate University",
  year: 2025,
  source: "mock",
};

describe("answerAsText", () => {
  it("copies the reply, then each project with its links", () => {
    expect(answerAsText({ text: "Yes. 1 education project on record.", projects: [admitly], blocks: [] })).toBe(
      ["Yes. 1 education project on record.", "", "Admitly (Northgate University, 2025): education", "Applicant portal: https://example.com/figma/admitly"].join("\n"),
    );
  });

  it("leads with the badge's verdict and pastes the brief without its formatting", () => {
    const text = answerAsText({ text: "**1 education project**, newest first.\n\n**Worth knowing.** Nothing.", projects: [], blocks: [], verdict: "yes" });
    expect(text).toBe("Yes. 1 education project, newest first.\n\nWorth knowing. Nothing.");
    // Text that already opens with the verdict, as the agent's does, isn't given it twice.
    expect(answerAsText({ text: "Partly. Two come close.", projects: [], blocks: [], verdict: "partly" })).toBe("Partly. Two come close.");
  });

  it("adds a project's links and team when the answer shows them", () => {
    const text = answerAsText({
      text: "6 people worked on Admitly.",
      projects: [],
      blocks: [
        { kind: "team", slug: "admitly", name: "Admitly", members: [{ role: "Delivery lead", people: ["Usman Raza"] }], client_contact: null },
        { kind: "links", slug: "admitly", name: "Admitly", groups: [{ group: "Live", links: [{ label: "Portal", url: "https://example.com/live" }] }] },
      ],
    });
    expect(text).toContain("Delivery lead: Usman Raza");
    expect(text).toContain("Live, Portal: https://example.com/live");
  });

  it("copies only the public summary for client-safe text", () => {
    const text = answerAsText({
      text: "Client-safe text for Fluentry.",
      projects: [],
      blocks: [
        {
          kind: "brief",
          slug: "fluentry",
          name: "Fluentry",
          client: null,
          meta: [],
          nda: true,
          client_safe: true,
          summary: "A speaking-practice app employers offer their staff.",
          facts: [],
          metrics: [],
          testimonial: null,
        },
      ],
    });
    expect(text).toBe("Fluentry: A speaking-practice app employers offer their staff.");
  });
});

describe("ndaProjectsIn", () => {
  const fluentry: AnswerProject = { ...admitly, slug: "fluentry", name: "Fluentry", nda: true };
  const brief = { kind: "brief" as const, slug: "fluentry", name: "Fluentry", client: null, meta: [], nda: true, facts: [], metrics: [], testimonial: null };

  it("names each NDA project the copied text would carry, once", () => {
    expect(ndaProjectsIn({ projects: [admitly, fluentry], blocks: [{ ...brief, client_safe: false, summary: "Internal." }] })).toEqual(["Fluentry"]);
    const screens = { kind: "screens" as const, items: [{ slug: "calmly-care", name: "Calmly Care", url: "/api/files/x.jpg", nda: true }], total: 1 };
    expect(ndaProjectsIn({ projects: [], blocks: [screens] })).toEqual(["Calmly Care"]);
    expect(ndaProjectsIn({ projects: [admitly], blocks: [] })).toEqual([]);
  });

  it("carries none for client-safe text", () => {
    expect(ndaProjectsIn({ projects: [fluentry], blocks: [{ ...brief, client_safe: true, summary: "Public." }] })).toEqual([]);
  });
});

