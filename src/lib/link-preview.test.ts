import { describe, expect, it } from "vitest";
import { linkHost, linkPreview, screenName } from "./link-preview";

const screen = (n: number, caption?: string) => ({ url: `/api/files/projects/admitly/${n}.jpg`, ...(caption && { caption }) });
const admitly = {
  screens: [
    screen(1, "Applicant portal: live status for every step of the application"),
    screen(2, "Admissions dashboard: applications by stage and the officer's review queue"),
    screen(3, "Admissions messages: officers answer applicants in one thread"),
    screen(4, "Settings"),
  ],
  summary: "A university admissions platform where applicants track every step of their application.",
};
const link = (label: string, url = "https://www.example.com/figma/admitly") => ({ label, url });

describe("linkPreview", () => {
  it("leads with the screen whose caption names the link, and says what it shows", () => {
    const preview = linkPreview(link("Review dashboard"), admitly);
    expect(preview.image).toBe("/api/files/projects/admitly/2.jpg");
    expect(preview.note).toBe("Admissions dashboard: applications by stage and the officer's review queue");
    expect(preview.screens.map((item) => item.name)).toEqual(["Admissions dashboard", "Applicant portal", "Admissions messages"]);
  });

  it("falls back to the cover and the project summary", () => {
    const preview = linkPreview(link("Project folder"), admitly);
    expect(preview.image).toBe("/api/files/projects/admitly/1.jpg");
    expect(preview.note).toBe(admitly.summary);
  });

  it("keeps to three screens, and still previews a project with none", () => {
    expect(linkPreview(link("Case study"), admitly).screens).toHaveLength(3);
    expect(linkPreview(link("Case study"), { screens: [] })).toEqual({ host: "example.com", screens: [] });
  });

  it("shortens a long note at a word", () => {
    const long = { screens: [], summary: `${"word ".repeat(40)}end.` };
    const note = linkPreview(link("Site"), long).note ?? "";
    expect(note.length).toBeLessThanOrEqual(141);
    expect(note.endsWith("…")).toBe(true);
    expect(note).not.toMatch(/ …$/);
  });
});

describe("linkHost and screenName", () => {
  it("show the host people recognise, and a screen's short name", () => {
    expect(linkHost("https://www.figma.com/file/abc")).toBe("figma.com");
    expect(linkHost("not a url")).toBe("not a url");
    expect(screenName("Applicant portal: live status")).toBe("Applicant portal");
    expect(screenName(undefined)).toBeUndefined();
  });
});

describe("link kinds", () => {
  it("take the record's group, or guess from the address", async () => {
    const { asLinkKind, guessLinkKind } = await import("./link-kind");
    expect(asLinkKind("Figma")).toBe("Figma");
    expect(asLinkKind("Website")).toBe("Link");
    expect(guessLinkKind("https://www.figma.com/file/abc")).toBe("Figma");
    expect(guessLinkKind("https://example.com/proto/admitly")).toBe("Prototype");
    expect(guessLinkKind("https://example.com/live/admitly")).toBe("Live");
    expect(guessLinkKind("https://drive.google.com/x")).toBe("Drive");
    expect(guessLinkKind("https://example.com/work/admitly")).toBe("Case study");
    expect(guessLinkKind("not a url")).toBe("Link");
  });
});
