import { describe, expect, it } from "vitest";
import { answerBlockSchema } from "./answer-blocks";
import { askEventSchema, askRequestSchema } from "./answer";

describe("answerBlockSchema", () => {
  it("accepts a project list that links inside the app", () => {
    const block = { kind: "project_list", slugs: ["admitly"], total: 4, see_all: { label: "See all 4 in Projects", href: "/projects?industry=education" } };
    expect(answerBlockSchema.parse(block)).toEqual(block);
  });

  it("refuses a see-all link that leaves the app", () => {
    for (const href of ["https://evil.example", "//evil.example", "javascript:alert(1)"]) {
      const block = { kind: "project_list", slugs: ["admitly"], total: 1, see_all: { label: "See all", href } };
      expect(answerBlockSchema.safeParse(block).success).toBe(false);
    }
  });

  it("offers at most three follow-ups and at least two choices", () => {
    expect(answerBlockSchema.safeParse({ kind: "follow_ups", questions: ["a", "b", "c", "d"] }).success).toBe(false);
    expect(answerBlockSchema.safeParse({ kind: "choices", prompt: "Which one?", options: [{ label: "A", question: "Tell me about A" }] }).success).toBe(false);
  });

  it("only takes http(s) links and site or https images", () => {
    const links = { kind: "links", slug: "admitly", name: "Admitly", groups: [{ group: "Figma", links: [{ label: "File", url: "javascript:alert(1)" }] }] };
    expect(answerBlockSchema.safeParse(links).success).toBe(false);
    const visuals = { kind: "visuals", slug: "admitly", name: "Admitly", screens: [{ url: "data:image/png;base64,AAAA" }], total: 1 };
    expect(answerBlockSchema.safeParse(visuals).success).toBe(false);
  });
});

describe("askEventSchema", () => {
  it("carries blocks, criteria for partly answers, and error codes with a retry time", () => {
    expect(askEventSchema.parse({ type: "blocks", blocks: [{ kind: "follow_ups", questions: ["Who worked on it?"] }] }).type).toBe("blocks");
    expect(
      askEventSchema.parse({ type: "answer", verdict: "partly", projects: [], records: [], criteria: [{ label: "education", met: true }] }),
    ).toMatchObject({ criteria: [{ label: "education", met: true }] });
    expect(askEventSchema.parse({ type: "error", message: "Slow down.", code: "rate_limited", retry_after_s: 12 })).toMatchObject({ retry_after_s: 12 });
    expect(askEventSchema.safeParse({ type: "error", message: "x", code: "made_up" }).success).toBe(false);
  });
});

describe("askRequestSchema", () => {
  it("keeps the projects an earlier turn showed, up to five", () => {
    const history = [{ question: "Any education work?", answer: "Yes.", projects: ["admitly", "fluentry"] }];
    expect(askRequestSchema.parse({ question: "Who worked on it?", history }).history[0]?.projects).toEqual(["admitly", "fluentry"]);
    const tooMany = [{ question: "q", answer: "a", projects: ["a", "b", "c", "d", "e", "f"] }];
    expect(askRequestSchema.safeParse({ question: "q", history: tooMany }).success).toBe(false);
  });
});
