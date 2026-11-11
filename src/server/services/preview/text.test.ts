import { describe, expect, it } from "vitest";
import type { Criterion } from "./match";
import { criteriaPhrase, listPhrase, questionPhrase, searchText } from "./text";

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

  it("says tags the way a sentence does, not stacked labels", () => {
    const of = (list: "product_types" | "ai_features" | "flows" | "business_model", keys: string[], label: string): Criterion => ({ kind: "tag", list, keys, label });
    expect(criteriaPhrase([tag("healthcare"), of("ai_features", ["chatbot"], "chatbot")], 1)).toBe("healthcare project with a chatbot");
    expect(criteriaPhrase([tag("fintech"), of("product_types", ["mobile_app_ios"], "mobile app iOS")], 2)).toBe("fintech iOS apps");
    expect(criteriaPhrase([of("product_types", ["mobile_app_ios", "mobile_app_android"], "mobile app")], 3)).toBe("mobile apps");
    expect(criteriaPhrase([of("business_model", ["b2b"], "B2B"), of("flows", ["content_creation"], "posting / content creation")], 2)).toBe(
      "B2B projects with content creation flows",
    );
    expect(criteriaPhrase([of("ai_features", ["chatbot", "ai_search"], "ai")], 2)).toBe("projects with AI features");
  });

  it("keeps follow-up questions in the words the preview reads back", () => {
    const checkout: Criterion = { kind: "tag", list: "flows", keys: ["checkout"], label: "checkout" };
    expect(questionPhrase([tag("healthcare"), checkout])).toBe("healthcare checkout projects");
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
