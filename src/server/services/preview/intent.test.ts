import { describe, expect, it } from "vitest";
import { leadSection, readIntent, sectionQuestion } from "./intent";

describe("readIntent", () => {
  it("reads the parts of a project a question asks about", () => {
    expect(readIntent("What did we build for Admitly, and who worked on it?").sections).toEqual(["build", "team"]);
    expect(readIntent("Share the Figma link for Vocable").sections).toEqual(["links"]);
    expect(readIntent("Show the screens for Admitly").sections).toEqual(["visuals"]);
    expect(readIntent("I need client-safe text for a proposal").sections).toEqual(["client_safe"]);
    expect(readIntent("Tell me everything about Admitly").sections).toEqual(["brief"]);
  });

  it("doesn't treat a passing 'about' as a request for a full brief", () => {
    expect(readIntent("Who worked on the project you told me about?").sections).toEqual(["team"]);
  });

  it("tells yes/no questions, lists and references back apart", () => {
    expect(readIntent("Have we built a VR game?")).toMatchObject({ asksYesNo: true, asksList: false });
    expect(readIntent("Which fintech apps did we design?")).toMatchObject({ asksYesNo: false, asksList: true });
    expect(readIntent("Who worked on it?").pronoun).toBe(true);
    expect(readIntent("Any education platforms?").pronoun).toBe(false);
  });
});

describe("leadSection and sectionQuestion", () => {
  it("leads with the most specific part asked for", () => {
    expect(leadSection(["team", "build"])).toBe("build");
    expect(leadSection([])).toBe("brief");
  });

  it("words follow-ups so they make sense on their own", () => {
    expect(sectionQuestion("team", "Admitly")).toBe("Who worked on Admitly?");
    expect(sectionQuestion("brief", "Admitly")).toBe("Tell me everything about Admitly");
  });
});
