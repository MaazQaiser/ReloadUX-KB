import { describe, expect, it } from "vitest";
import { answerProjectSchema } from "./answer";

const base = {
  slug: "admitly",
  name: "Admitly",
  industry: "education",
  product_types: ["web_app"],
  why: "An admissions platform.",
  links: [],
};

describe("answerProjectSchema source", () => {
  it("defaults older cards without source to mock so saved chats keep the same UI", () => {
    expect(answerProjectSchema.parse(base).source).toBe("mock");
  });

  it("accepts Notion provenance on the same card shape", () => {
    expect(answerProjectSchema.parse({ ...base, source: "notion" })).toMatchObject({
      slug: "admitly",
      source: "notion",
    });
  });
});
