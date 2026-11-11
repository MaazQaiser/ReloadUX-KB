import { describe, expect, it } from "vitest";
import { leadsOf, recordHas, startWith } from "./pointers";
import { libraryEntry } from "./test-library";

const full = libraryEntry(
  { name: "Admitly", slug: "admitly", industry: "education", what_we_did: "Designed it.", metrics: [{ label: "faster", value: "2x" }], visuals: ["64b7f0c2a1b2c3d4e5f60799"] },
  { lead: "Sara Malik" },
);
const thin = libraryEntry({ name: "Casebook", slug: "casebook", industry: "legal" }, { lead: "Ayesha Noor" });
const gone = libraryEntry({ name: "Questline", slug: "questline", industry: "gaming", outcomes: "Shipped." }, { lead: "Hamza Tariq", leadLeft: true });

describe("pointers", () => {
  it("counts what a record holds, not how good the work was", () => {
    expect(recordHas(full)).toEqual(["the story", "results in numbers", "screens"]);
    expect(recordHas(thin)).toEqual([]);
  });

  it("starts with the fullest record, only when it stands out", () => {
    expect(startWith([thin, full])).toEqual({ name: "Admitly", has: ["the story", "results in numbers", "screens"], lead: "Sara Malik" });
    expect(startWith([full])).toBeNull();
    expect(startWith([thin, gone])).toBeNull();
  });

  it("sends people to leads who are still here, grouped by person", () => {
    const also = libraryEntry({ name: "Calmly Care", slug: "calmly-care", industry: "healthcare" }, { lead: "Sara Malik" });
    expect(leadsOf([full, gone, also])).toEqual([{ name: "Sara Malik", projects: ["Admitly", "Calmly Care"] }]);
  });
});
