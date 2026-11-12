import { describe, expect, it } from "vitest";
import { builtInCatalog } from "./tag-catalog";
import { linkedTags, tagLink, type LinkRecord } from "./tag-links";

const link = (label: string, path: string) => ({ label, url: `https://example.com/${path}` });

// Admitly's links, as the preview record keeps them.
const admitly: LinkRecord = {
  figma_files: [link("Applicant portal", "figma/admitly-portal"), link("Review dashboard", "figma/admitly-dashboard")],
  prototype_url: [link("Applicant prototype", "proto/admitly")],
  live_url: [link("Applicant portal", "live/admitly")],
  case_study_url: [link("Case study", "work/admitly")],
  drive_folder: [link("Project folder", "drive/admitly")],
};

const empty: LinkRecord = { figma_files: [], prototype_url: [], live_url: [], case_study_url: [], drive_folder: [] };

describe("tagLink", () => {
  it("opens the work the tag names, with the group it came from", () => {
    expect(tagLink("web_app", "web app", admitly)).toEqual({ ...link("Applicant portal", "live/admitly"), kind: "Live" });
    expect(tagLink("ux_ui_design", "UX/UI design", admitly)).toEqual({ ...link("Applicant portal", "figma/admitly-portal"), kind: "Figma" });
    expect(tagLink("prototyping", "prototyping", admitly)).toEqual({ ...link("Applicant prototype", "proto/admitly"), kind: "Prototype" });
    expect(tagLink("research", "research", admitly)).toEqual({ ...link("Project folder", "drive/admitly"), kind: "Drive" });
  });

  it("prefers a link whose name matches the tag, over the first kind", () => {
    expect(tagLink("dashboard", "dashboard", admitly)).toEqual({ ...link("Review dashboard", "figma/admitly-dashboard"), kind: "Figma" });
  });

  it("falls back to the next kind, and stays plain when none fits", () => {
    const designOnly = { ...empty, figma_files: [link("App design", "figma/app")] };
    expect(tagLink("web_app", "web app", designOnly)?.kind).toBe("Figma");
    expect(tagLink("research", "research", { ...empty, case_study_url: [link("Case study", "work/x")] })?.kind).toBe("Case study");
    expect(tagLink("prototyping", "prototyping", designOnly)).toBeNull();
  });

  it("keeps tags added in Settings plain, and never links anything but the web", () => {
    expect(tagLink("vr_headset", "VR headset", admitly)).toBeNull();
    expect(tagLink("ux_ui_design", "UX/UI design", { ...empty, figma_files: [{ label: "Bad", url: "javascript:alert(1)" }] })).toBeNull();
  });
});

describe("linkedTags", () => {
  it("labels each tag and gives it its link or none", () => {
    const tags = linkedTags(["web_app", "dashboard"], builtInCatalog().product_types, { ...empty, live_url: [link("Site", "live")] });
    expect(tags).toEqual([
      { label: "web app", link: { ...link("Site", "live"), kind: "Live" } },
      { label: "dashboard", link: { ...link("Site", "live"), kind: "Live" } },
    ]);
    expect(linkedTags(["research"], builtInCatalog().services, empty)).toEqual([{ label: "research", link: null }]);
  });
});
