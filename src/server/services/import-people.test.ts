import { describe, expect, it, vi } from "vitest";
import type { Person } from "@/schemas/person";
import { cleanPersonName, ImportPeople } from "./import-people";
import * as peopleService from "./people";

vi.mock("./people");

const person = (id: string, name: string, updated_by = "system:notion-import"): Person => ({
  id: id.repeat(24),
  name,
  slug: name.toLowerCase().replace(/\s+/g, "-"),
  roles: ["designer"],
  active: true,
  updated_by,
  updated_at: new Date("2026-11-20T00:00:00Z"),
});

describe("cleanPersonName", () => {
  it("fixes all-caps and all-lower names and trailing punctuation", () => {
    expect(cleanPersonName("ABDULLAH ASIM")).toBe("Abdullah Asim");
    expect(cleanPersonName("hira qaiser,")).toBe("Hira Qaiser");
    expect(cleanPersonName("Saliha shahzad")).toBe("Saliha Shahzad");
    expect(cleanPersonName("M. Ghufran")).toBe("M. Ghufran");
  });
});

describe("ImportPeople", () => {
  it("matches, creates full names before first names, and leaves ambiguous names out", async () => {
    let next = 0;
    vi.mocked(peopleService.findOrCreatePersonByName).mockImplementation(async (name) => ({ ok: true, value: person(String(++next), name) }));
    const library = [person("a", "Amna Hassan"), person("b", "Amna Jalil"), person("c", "Shahmir"), person("d", "Sara Malik", "system:seed")];
    const people = new ImportPeople(library, { actor: "system:notion-backfill", dryRun: false });

    const outcomes = await people.settle(["Saliha", "Saliha shahzad", "Shahmir haider", "Amna", "Sara Malik"], "designer");

    expect(outcomes.get("Shahmir Haider")).toEqual({ kind: "matched", id: "c".repeat(24) });
    expect(outcomes.get("Saliha Shahzad")).toMatchObject({ kind: "created" });
    // The first name finds the full name created a moment before.
    expect(outcomes.get("Saliha")).toEqual({ kind: "matched", id: "1".repeat(24) });
    expect(outcomes.get("Amna")).toMatchObject({ kind: "ambiguous" });
    // Seed people are demo data; a real name never lands on them.
    expect(outcomes.get("Sara Malik")).toMatchObject({ kind: "created" });
    expect(people.idsFor(["Saliha", "saliha shahzad", "Amna"])).toEqual(["1".repeat(24)]);
  });

  it("creates nobody in a dry run but still reports who would be added", async () => {
    vi.mocked(peopleService.findOrCreatePersonByName).mockClear();
    const people = new ImportPeople([], { actor: "system:notion-backfill", dryRun: true });
    await people.settle(["Uswa"], "designer");
    expect(peopleService.findOrCreatePersonByName).not.toHaveBeenCalled();
    expect(people.summary().wouldCreate).toEqual(["Uswa"]);
    expect(people.idsFor(["Uswa"])).toEqual(["dry-run:Uswa"]);
  });
});
