/**
 * What a question asks for, read with plain patterns so the preview stays
 * predictable and testable. The real agent reads questions itself; this only
 * stands in until the Anthropic key is connected.
 */

/** Parts of one project a question can ask about. */
export type Section = "client_safe" | "build" | "team" | "scope" | "links" | "visuals" | "brief";

const SECTION_PATTERNS: [Section, RegExp][] = [
  ["client_safe", /client[- ]safe|proposal|public summary|for a pitch/],
  ["build", /what (did|have) we (build|built|make|made|do|done|deliver|delivered|design|designed)|deliverables|what we (built|delivered|made)|solution/],
  ["team", /\bwho\b|\bteam\b|worked on|designers?\b|developers?\b|delivery lead|account manager|\bpeople\b/],
  ["scope", /what was in|\bscope\b|features?\b|\bflows?\b|challenge|problem|personas?\b/],
  ["links", /\blinks?\b|figma|prototype|case study|live (url|link|site)|\bdrive\b/],
  ["visuals", /screens?\b|screenshots?|visuals?\b|mock-?ups?/],
  ["brief", /tell me (everything|more|all)|everything about|(all|full|more) (the )?details|details (of|on|about)|overview|summar(y|ise|ize)|\babout\b/],
];

/** The order sections are shown in, and which one leads the reply. */
export const SECTION_ORDER: readonly Section[] = ["client_safe", "build", "team", "scope", "links", "visuals", "brief"];

export interface Intent {
  sections: Section[];
  /** "Have we…?", "Did we…?", "Any…?": a matching question that gets a Yes / Partly / No. */
  asksYesNo: boolean;
  /** "Which…", "List…", "Show me…": a list, which gets no verdict. */
  asksList: boolean;
  /** Refers back to something earlier: "it", "this project", "them". */
  pronoun: boolean;
}

export function readIntent(question: string): Intent {
  const text = question.toLowerCase();
  const sections = SECTION_PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([section]) => section);
  return {
    // "Tell me about X" is a brief; "about" alone mustn't add a brief to a narrower question.
    sections: sections.length > 1 ? sections.filter((section) => section !== "brief" || /everything|details|overview|summar/.test(text)) : sections,
    asksYesNo: /^\s*(have|has|did|do|does|any|is there|are there|ever)\b/.test(text),
    asksList: /^\s*(which|list|show( me)?|what (are|were)|how many|name)\b/.test(text),
    pronoun: /\b(it|its|this|that|these|those|them|they|the project|this project|that one)\b/.test(text),
  };
}

/** A question about one project, worded so it makes sense on its own (follow-ups and choices). */
export function sectionQuestion(section: Section, name: string): string {
  switch (section) {
    case "client_safe":
      return `Give me client-safe text for ${name}`;
    case "build":
      return `What did we build for ${name}, and who worked on it?`;
    case "team":
      return `Who worked on ${name}?`;
    case "scope":
      return `What was in ${name}?`;
    case "links":
      return `Share the links for ${name}`;
    case "visuals":
      return `Show the screens for ${name}`;
    case "brief":
      return `Tell me everything about ${name}`;
  }
}

/** The section that leads a reply when a question asks for several. */
export function leadSection(sections: readonly Section[]): Section {
  return SECTION_ORDER.find((section) => sections.includes(section)) ?? "brief";
}
