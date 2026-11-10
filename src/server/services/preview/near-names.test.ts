import { describe, expect, it } from "vitest";
import type { Project } from "@/schemas/project";
import type { LibraryEntry } from "./match";
import { closeProjectNames, editDistance, withName } from "./near-names";

const entry = (name: string, slug: string): LibraryEntry => ({ project: { name, slug } as Project, people: [] });
const library = [entry("Admitly", "admitly"), entry("Shiftready", "shiftready"), entry("Calmly Care", "calmly-care"), entry("Ledgerly", "ledgerly")];
const names = (question: string) => closeProjectNames(question, library).map(({ entry: { project }, typed }) => [project.name, typed]);

describe("editDistance", () => {
  it("counts the letters to change, add or drop", () => {
    expect(editDistance("admitley", "admitly")).toBe(1);
    expect(editDistance("ledgerly", "ledgerly")).toBe(0);
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("", "abc")).toBe(3);
  });
});

describe("closeProjectNames", () => {
  it("catches a typo, a name split in two and a name run together", () => {
    expect(names("Tell me everything about Admitley")).toEqual([["Admitly", "Admitley"]]);
    expect(names("Who worked on shift ready?")).toEqual([["Shiftready", "shift ready"]]);
    expect(names("What was in Calmlycare?")).toEqual([["Calmly Care", "Calmlycare"]]);
  });

  it("ignores short words and words too far from any name", () => {
    expect(names("Have we built an admin app?")).toEqual([]);
    expect(names("Tell me about the admissions project")).toEqual([]);
  });
});

describe("withName", () => {
  it("swaps the near miss for the name, however it was spaced", () => {
    expect(withName("Tell me everything about Admitley", "Admitley", "Admitly")).toBe("Tell me everything about Admitly");
    expect(withName("Who worked on shift-ready?", "shift ready", "Shiftready")).toBe("Who worked on Shiftready?");
  });
});
