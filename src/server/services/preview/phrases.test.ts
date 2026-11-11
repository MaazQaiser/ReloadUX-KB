import { describe, expect, it } from "vitest";
import {
  article,
  count,
  isFormer,
  metricsLine,
  personasPhrase,
  plainName,
  plural,
  productPhrase,
  servicesSpan,
  spoken,
  whenPhrase,
} from "./phrases";

describe("article", () => {
  it("follows the sound, not the spelling", () => {
    expect(["HR dashboard", "iOS app", "e-commerce site", "education app", "AI search", "MBA"].map(article)).toEqual(["an", "an", "an", "an", "an", "an"]);
    expect(["UX audit", "SaaS web app", "B2B tool", "university", "usability test", "fintech app", "one-pager"].map(article)).toEqual([
      "a",
      "a",
      "a",
      "a",
      "a",
      "a",
      "a",
    ]);
  });
});

describe("spoken tags", () => {
  it("turns labels into the words a sentence uses", () => {
    expect(spoken("product_types", "mobile app iOS")).toBe("iOS app");
    expect(spoken("flows", "posting / content creation")).toBe("content creation");
    expect(spoken("ai_features", "chatbot")).toBe("a chatbot");
    // Values with natural labels, and admin-added ones, read as they are.
    expect(spoken("product_types", "web app")).toBe("web app");
    expect(spoken("product_types", "kiosk")).toBe("kiosk");
  });

  it("names a project's product with its industry", () => {
    expect(productPhrase(["web app", "dashboard"], "education")).toBe("an education web app and dashboard");
    expect(productPhrase(["mobile app iOS", "mobile app Android"], "fintech")).toBe("a fintech iOS and Android app");
    expect(productPhrase(["website", "mobile app iOS"], "e-commerce")).toBe("an e-commerce website and iOS app");
    expect(productPhrase(["dashboard"], "HR")).toBe("an HR dashboard");
    expect(productPhrase(["branding only"], "other")).toBe("a brand identity");
  });

  it("pluralises nouns", () => {
    expect(["web app", "brand identity", "design system", "class"].map(plural)).toEqual(["web apps", "brand identities", "design systems", "classes"]);
  });
});

describe("personasPhrase", () => {
  it("reads personas as archetypes, keeping acronyms, at most three", () => {
    expect(personasPhrase(["International applicant", "Admissions officer"])).toBe("an international applicant and an admissions officer");
    expect(personasPhrase(["HR manager at a 200-person company"])).toBe("an HR manager at a 200-person company");
    expect(personasPhrase(["Teacher", "Student", "Parent", "Principal"])).toBe("a teacher, a student, a parent and 1 more");
  });
});

describe("servicesSpan", () => {
  it("gives the span of a long engagement and the list of a short one", () => {
    expect(servicesSpan(["UX/UI design", "front-end code", "research", "prototyping", "dev handoff", "usability testing"])).toBe(
      "from research to front-end code",
    );
    expect(servicesSpan(["prototyping", "UX/UI design"])).toBe("UX/UI design and prototyping");
    expect(servicesSpan([])).toBeNull();
  });
});

describe("facts", () => {
  it("reads results, dates and counts as a sentence would", () => {
    expect(
      metricsLine([
        { label: "fewer status emails", value: "62%" },
        { label: "less review time per file", value: "48%" },
      ]),
    ).toBe("62% fewer status emails · 48% less review time per file");
    expect(whenPhrase({ status: "delivered", delivery_date: new Date("2025-06-27"), duration_weeks: 24 })).toBe("delivered in June 2025 after 24 weeks");
    expect(whenPhrase({ status: "delivered", year: 2023 })).toBe("delivered in 2023");
    expect(whenPhrase({ status: "ongoing", start_date: new Date("2026-08-03") })).toBe("in progress since August 2026");
    expect(whenPhrase({ status: "paused" })).toBe("paused");
    expect(count(1, "person", "people")).toBe("1 person");
    expect(count(9, "person", "people")).toBe("9 people");
    expect(count(3, "screen")).toBe("3 screens");
  });

  it("knows who has left", () => {
    expect(isFormer("Hamza Tariq (former)")).toBe(true);
    expect(plainName("Hamza Tariq (former)")).toBe("Hamza Tariq");
    expect(isFormer("Sara Malik")).toBe(false);
  });
});
