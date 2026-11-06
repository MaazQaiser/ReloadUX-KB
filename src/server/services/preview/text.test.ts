import { describe, expect, it } from "vitest";
import type { Criterion } from "./match";
import { criteriaPhrase, listPhrase, searchText } from "./text";

const tag = (label: string): Criterion => ({ kind: "tag", list: "industry", keys: [label], label });
const word = (label: string): Criterion => ({ kind: "word", word: label.toLowerCase(), label });

describe("listPhrase", () => {
  it("joins with commas and a final 'and'", () => {
    expect(listPhrase([])).toBe("");
    expect(listPhrase(["a"])).toBe("a");
    expect(listPhrase(["a", "b", "c"])).toBe("a, b and c");
  });
});

describe("criteriaPhrase", () => {
  it("puts tags before the noun and people, years and words after it", () => {
    const person: Criterion = { kind: "person", name: "Sara Malik", label: "Sara Malik" };
    const year: Criterion = { kind: "year", year: 2025, label: "delivered in 2025" };
    expect(criteriaPhrase([tag("fintech"), person, year], 2)).toBe("fintech projects with Sara Malik delivered in 2025");
    expect(criteriaPhrase([tag("education")], 1)).toBe("education project");
  });
});

describe("searchText", () => {
  it("opens with the verdict and states limits first", () => {
    expect(searchText({ kind: "yes", total: 4, criteria: [tag("education")], ndaNames: ["Fluentry"] })).toBe(
      "Yes. 4 education projects on record. Fluentry is under NDA, so use the client-safe summary outside the team.",
    );
    expect(searchText({ kind: "partly", total: 4, met: [tag("education")], missing: [word("kids")], ndaNames: [] })).toBe(
      "Partly. 4 education projects on record, but none mention “kids”.",
    );
    expect(
      searchText({ kind: "no", criteria: [word("VR"), word("game")], closest: { name: "Questline", covers: [word("game")], missing: [word("VR")] } }),
    ).toBe("No. Nothing on record matches “VR game”. The closest is Questline: it covers game, not VR.");
    expect(searchText({ kind: "zero", criteria: [word("wifi")], asksYesNo: false })).toBe("Nothing on record matches “wifi”, and nothing comes close.");
  });
});
