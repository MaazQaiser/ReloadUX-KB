import { describe, expect, it } from "vitest";
import type { Criterion } from "./match";
import { libraryEntry } from "./test-library";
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
  const admitly = libraryEntry(
    {
      name: "Admitly",
      slug: "admitly",
      industry: "education",
      challenge: "Applicants emailed for updates.",
      metrics: [{ label: "fewer status emails", value: "62%" }],
      testimonial: "One screen. — Priya Nair",
    },
    { lead: "Sara Malik" },
  );
  const fluentry = libraryEntry({ name: "Fluentry", slug: "fluentry", industry: "education", nda: true, outcomes: "Retention doubled." }, { lead: "Hamza Tariq" });
  const learnloop = libraryEntry({ name: "Learnloop", slug: "learnloop", industry: "education" }, { lead: "Ayesha Noor", leadLeft: true });
  const education = [fluentry, admitly, learnloop];

  it("says what was found, where to start and what to watch for", () => {
    expect(searchText({ kind: "yes", criteria: [tag("education")], entries: education })).toBe(
      [
        "**3 education projects**, newest first.",
        "",
        "**Where to start.** **Admitly** has the fullest record: the story, results in numbers and a client quote. Sara Malik led the design.",
        "",
        "**Worth knowing.** Fluentry is under NDA, so use its client-safe summary outside the team.",
      ].join("\n"),
    );
  });

  it("names the one match and its lead", () => {
    expect(searchText({ kind: "list", criteria: [tag("education")], entries: [admitly] })).toBe(
      "**1 education project**: Admitly.\n\n**Who to ask.** The lead designer: Sara Malik (Admitly).",
    );
  });

  it("is straight about a Partly, and sends people to the leads still here", () => {
    expect(searchText({ kind: "partly", met: [tag("education")], missing: [word("kids")], entries: education })).toBe(
      [
        "**We've built 3 education projects, but none of the records mention “kids”.**",
        "",
        "**Who to ask.** The lead designers: Hamza Tariq (Fluentry) and Sara Malik (Admitly).",
        "",
        "**Worth knowing.** Fluentry is under NDA, so use its client-safe summary outside the team.",
      ].join("\n"),
    );
  });

  it("says No plainly, with what the closest shares and where it falls short", () => {
    const questline = libraryEntry({ name: "Questline", slug: "questline", industry: "gaming" }, { lead: "Hamza Tariq" });
    expect(searchText({ kind: "no", criteria: [word("VR"), word("game")], closest: { entry: questline, covers: [word("game")], missing: [word("VR")] } })).toBe(
      [
        "**Nothing we've built matches “VR game”.**",
        "",
        "The closest is **Questline**, which mentions “game”, but nothing in its record mentions “VR”.",
        "",
        "**Who to ask.** Hamza Tariq led Questline's design.",
      ].join("\n"),
    );
    const person: Criterion = { kind: "person", name: "Sara Malik", label: "Sara Malik" };
    expect(searchText({ kind: "no", criteria: [tag("fintech"), person], closest: { entry: learnloop, covers: [tag("fintech")], missing: [person] } })).toBe(
      "**Nothing we've built matches fintech projects with Sara Malik.**\n\nThe closest is **Learnloop**, a fintech project, but Sara Malik isn't on its team.",
    );
  });

  it("knows its limits when nothing comes close, and handles typos and vague questions", () => {
    expect(searchText({ kind: "zero", criteria: [word("wifi")] })).toBe(
      "**Nothing we've built matches “wifi”**, and nothing comes close.\n\nI only know reloadux's past projects: what we built, for whom, who worked on them and where the files are.",
    );
    expect(searchText({ kind: "zero", criteria: [tag("legal")] })).toContain("Try a broader question; there are a few below.");
    expect(searchText({ kind: "near_name", typed: "Ledgerley", name: "Ledgerly" })).toBe("**I don't have a project called “Ledgerley”.** Did you mean **Ledgerly**?");
    expect(searchText({ kind: "unclear" })).toMatch(/^\*\*I couldn't tell what to look for\.\*\*/);
  });
});
