import { describe, expect, it } from "vitest";
import { AI_CONFIG } from "@/server/ai/config";
import { checkAnswer, lengthProblem, nameMentioned, wordCount, type SubmittedAnswer } from "./answer";

const library = [
  { slug: "calmly-care", name: "Calmly Care" },
  { slug: "ledgerly", name: "Ledgerly" },
];
const known = { library, people: ["Sara Malik", "Ali"] };
const seen = (slugs: string[], text = "") => ({ slugs: new Set(slugs), text });
const answer = (overrides: Partial<SubmittedAnswer> = {}): SubmittedAnswer => ({
  verdict: "yes",
  projects: [{ slug: "calmly-care", why: "Healthcare chatbot" }],
  answer: "Yes: Calmly Care.",
  ...overrides,
});

describe("checkAnswer", () => {
  it("accepts an answer that only cites and names projects tools returned", () => {
    expect(checkAnswer(answer(), seen(["calmly-care"]), known)).toEqual({ ok: true });
  });

  it("rejects a cited project no tool returned", () => {
    expect(checkAnswer(answer(), seen([]), known)).toMatchObject({ ok: false, problems: expect.arrayContaining([expect.stringContaining("calmly-care")]) });
  });

  it("rejects the same project cited twice", () => {
    const twice = answer({ projects: [{ slug: "calmly-care", why: "first" }, { slug: "calmly-care", why: "again" }] });
    expect(checkAnswer(twice, seen(["calmly-care"]), known)).toMatchObject({ ok: false });
  });

  it("rejects text that names a library project no tool returned", () => {
    const result = checkAnswer(answer({ answer: "Calmly Care, and Ledgerly too." }), seen(["calmly-care"]), known);
    expect(result).toMatchObject({ ok: false, problems: [expect.stringContaining("Ledgerly")] });
  });
});

describe("checkAnswer people and links", () => {
  const toolText = '<tool_data tool="get_project">{"lead_designer":"Sara Malik","figma_files":[{"url":"https://www.figma.com/file/abc"}]}</tool_data>';

  it("accepts people and links a tool returned", () => {
    const text = "Yes: Calmly Care, led by Sara Malik. Designs: https://www.figma.com/file/abc.";
    expect(checkAnswer(answer({ answer: text }), seen(["calmly-care"], toolText), known)).toEqual({ ok: true });
  });

  it("rejects a library person no tool returned", () => {
    const result = checkAnswer(answer({ answer: "Calmly Care, led by Sara Malik." }), seen(["calmly-care"]), known);
    expect(result).toMatchObject({ ok: false, problems: [expect.stringContaining("Sara Malik")] });
  });

  it("ignores very short names that turn up inside other words", () => {
    expect(checkAnswer(answer({ answer: "Calmly Care, with Ali." }), seen(["calmly-care"]), known)).toEqual({ ok: true });
  });

  it("rejects a link no tool returned", () => {
    const result = checkAnswer(answer({ answer: "Calmly Care: https://example.com/made-up" }), seen(["calmly-care"], toolText), known);
    expect(result).toMatchObject({ ok: false, problems: [expect.stringContaining("https://example.com/made-up")] });
  });
});

describe("lengthProblem", () => {
  const limit = AI_CONFIG.agent.maxAnswerWords;
  const words = (count: number) => `Yes: Calmly Care.${" word".repeat(count - 3)}`;

  it("accepts an answer at the word limit", () => {
    expect(wordCount(words(limit))).toBe(limit);
    expect(lengthProblem({ answer: words(limit) })).toBeNull();
  });

  it("explains how long an answer over the limit is", () => {
    expect(lengthProblem({ answer: words(limit + 1) })).toContain(`${limit + 1} words`);
  });
});

describe("nameMentioned", () => {
  it("matches whole names, as written", () => {
    expect(nameMentioned("Ledgerly", "We built Ledgerly.")).toBe(true);
    expect(nameMentioned("Ledgerly", "Ledgerlyish things")).toBe(false);
  });

  it("doesn't take an ordinary word for a project named like it", () => {
    expect(nameMentioned("Safe", "Use its client-safe summary.")).toBe(false);
    expect(nameMentioned("Safe", "It is safe to share.")).toBe(false);
    expect(nameMentioned("Safe", "We built Safe for a bank.")).toBe(true);
  });
});

describe("checkAnswer with a project named like a common word", () => {
  it("accepts an NDA answer that mentions the client-safe summary", () => {
    const withSafe = { library: [...library, { slug: "safe", name: "Safe" }], people: [] };
    const text = "Calmly Care is under NDA, so use its client-safe summary outside the team.";
    expect(checkAnswer(answer({ answer: text }), seen(["calmly-care"]), withSafe)).toEqual({ ok: true });
  });
});
