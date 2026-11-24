import { describe, expect, it } from "vitest";
import type { Project } from "@/schemas/project";
import { replacePerson } from "./merge-people";

const id = (c: string) => c.repeat(24);
const project = {
  lead_designer: id("a"),
  designers: [id("b"), id("c")],
  account_manager: id("b"),
  team: [
    { person: id("b"), role: "qa_engineer" },
    { person: id("c"), role: "qa_engineer" },
  ],
} as const;

describe("replacePerson", () => {
  it("puts the real person everywhere the duplicate was, each place once", () => {
    const merged = replacePerson({ ...project } as unknown as Project, id("b"), id("c"));
    expect(merged).toMatchObject({ lead_designer: id("a"), designers: [id("c")], account_manager: id("c"), team: [{ person: id("c"), role: "qa_engineer" }] });
  });

  it("drops the real person from designers when they become the lead", () => {
    const merged = replacePerson({ ...project, lead_designer: id("d") } as unknown as Project, id("d"), id("b"));
    expect(merged?.lead_designer).toBe(id("b"));
    expect(merged?.designers).toEqual([id("c")]);
  });

  it("leaves projects that don't name the duplicate alone", () => {
    expect(replacePerson(project as unknown as Project, id("e"), id("a"))).toBeNull();
  });
});
