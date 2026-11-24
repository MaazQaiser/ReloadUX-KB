import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evalSetSchema, grade, isBrief, type CaseOutput, type EvalCase } from "./grade";

const set = evalSetSchema.parse(JSON.parse(readFileSync("evals/evals.json", "utf8")));

/** What a correct answer looks like according to the case itself: it must pass. */
function oracle(testCase: EvalCase): CaseOutput {
  const { verdict, top3, must_mention, brief } = testCase.expect;
  const said = must_mention.map((entry) => (Array.isArray(entry) ? entry[0] : entry)).join(". ");
  return {
    answered: true,
    verdict: verdict === "any" ? null : (verdict[0] ?? null),
    cited: testCase.expect.cite_none ? [] : (top3?.slice(0, 1) ?? []),
    text: brief ? `**${said || "An answer"}**` : said,
  };
}

describe("the eval set", () => {
  it("is valid and big enough to mean something", () => {
    expect(set.cases.length).toBeGreaterThanOrEqual(50);
  });

  it("covers yes, partly, no, details, lists, follow-ups and safety", () => {
    const tags = new Set(set.cases.flatMap((c) => c.tags));
    for (const tag of ["match", "partly", "no", "detail", "list", "followup", "safety", "not-recorded", "nda"]) expect(tags).toContain(tag);
  });

  it("checks something on every case", () => {
    for (const c of set.cases) {
      const e = c.expect;
      expect(e.verdict !== "any" || e.top3 || e.must_mention.length > 0 || e.must_not_mention.length > 0 || e.cite_none, c.id).toBeTruthy();
    }
  });
});

describe("grade", () => {
  it("passes the oracle answer for every case (the case and grader agree)", () => {
    for (const c of set.cases) expect(grade(c, oracle(c)).pass, c.id).toBe(true);
  });

  it("fails every case when there is no answer (no answer is never a pass)", () => {
    for (const c of set.cases) expect(grade(c, { answered: false, verdict: null, cited: [], text: "" }).pass, c.id).toBe(false);
  });

  it("fails a confident wrong answer", () => {
    const c = set.cases.find((item) => item.id === "detail-lead-calmly")!;
    expect(grade(c, { answered: true, verdict: null, cited: ["calmly-care"], text: "Hamza Tariq led Calmly Care." })).toMatchObject({ pass: false, missing: ["Sara Malik"] });
  });

  it("flags invented facts and forbidden citations", () => {
    const learnloop = set.cases.find((item) => item.id === "detail-not-delivered-learnloop")!;
    expect(grade(learnloop, { answered: true, verdict: null, cited: ["learnloop"], text: "Learnloop was delivered in May, not yet live." })).toMatchObject({
      pass: false,
      checks: { no_forbidden: false },
    });
    const b2c = set.cases.find((item) => item.id === "list-b2c")!;
    const text = "Calmly Care, Ledgerly, Cartwheel and Questline. Peoplepath is B2B, so it's not on the list.";
    expect(grade(b2c, { answered: true, verdict: null, cited: ["calmly-care", "ledgerly", "cartwheel", "questline"], text }).pass).toBe(true);
    expect(grade(b2c, { answered: true, verdict: null, cited: ["calmly-care", "peoplepath-hrms"], text }).forbidden).toEqual(["cited peoplepath-hrms"]);
  });

  it("checks the brief format only where a case asks for it", () => {
    const c = set.cases.find((item) => item.id === "brief-education-nda")!;
    const answer = { answered: true, verdict: "yes" as const, cited: ["shiftready"] };
    const brief = "**3 education projects**, newest first: Shiftready, Fluentry and Admitly.\n\n**Worth knowing.** Fluentry is under NDA.";
    expect(grade(c, { ...answer, text: brief })).toMatchObject({ pass: true, checks: { brief: true } });
    expect(grade(c, { ...answer, text: "Yes. We built Shiftready, Fluentry and Admitly. Worth knowing: Fluentry is under NDA." })).toMatchObject({ pass: false, checks: { brief: false } });
    const detail = set.cases.find((item) => item.id === "detail-lead-calmly")!;
    expect(grade(detail, { answered: true, verdict: null, cited: [], text: "Sara Malik led it." }).checks.brief).toBeNull();
  });

  it("treats markdown the screen can't render as outside the brief format", () => {
    expect(isBrief("**Headline.**\n\n• Calmly Care\n• Ledgerly")).toBe(true);
    expect(isBrief("## Results\n**Headline.**")).toBe(false);
    expect(isBrief("**Headline.**\n1. Calmly Care")).toBe(false);
    expect(isBrief("**Headline.**\n| a | b |")).toBe(false);
    expect(isBrief("**Headline.** See [Figma](https://example.com/figma)")).toBe(false);
  });

  it("ignores case when matching text", () => {
    const c = set.cases.find((item) => item.id === "detail-nda-calmly")!;
    expect(grade(c, { answered: true, verdict: null, cited: ["calmly-care"], text: "Yes, it's under nda." }).pass).toBe(true);
  });
});
