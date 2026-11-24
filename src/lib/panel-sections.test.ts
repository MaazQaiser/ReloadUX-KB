import { describe, expect, it } from "vitest";
import { panelSections } from "./panel-sections";

const bare = { slug: "ledgerly", metrics: [], screens: [], screens_total: 0 };
const screen = (n: number) => ({ url: `/api/files/projects/ledgerly/${n}.jpg` });

describe("panelSections", () => {
  it("always offers the record's core sections, in reading order", () => {
    expect(panelSections(bare).map((section) => section.label)).toEqual(["Overview", "Scope", "Resources", "Timeline", "Links"]);
  });

  it("adds Results, Story and Screens only when the record has them", () => {
    const full = { ...bare, metrics: [{ label: "fewer status emails", value: "62%" }], challenge: "Spreadsheets.", screens: [screen(1), screen(2)], screens_total: 2 };
    expect(panelSections(full).map((section) => section.key)).toEqual(["overview", "results", "story", "scope", "team", "timeline", "screens", "links"]);
    expect(panelSections({ ...bare, testimonial: "It works." }).map((section) => section.key)).toContain("results");
  });

  it("leaves Screens out when the cover is the only one", () => {
    expect(panelSections({ ...bare, screens: [screen(1)], screens_total: 1 }).map((section) => section.key)).not.toContain("screens");
    expect(panelSections({ ...bare, screens: [screen(1)], screens_total: 5 }).map((section) => section.key)).toContain("screens");
  });

  it("gives each section an id unique to its project", () => {
    expect(panelSections(bare)[0]?.id).toBe("panel-ledgerly-overview");
  });
});
