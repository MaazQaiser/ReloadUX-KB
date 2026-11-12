import "server-only";
import { listPhrase } from "@/lib/list-phrase";
import { tagLabel, type TagCatalog } from "@/lib/tag-catalog";
import type { AnswerBlock } from "@/schemas/answer-blocks";
import type { AnswerCriterion, AnswerRecord, AnswerVerdict, AskHistoryTurn } from "@/schemas/answer";
import { projectSearchHref, type ProjectFilters } from "@/schemas/project-filters";
import {
  briefBlock,
  clip,
  closestMatchBlock,
  deliverablesBlock,
  linksBlock,
  notRecordedBlock,
  scopeBlock,
  teamBlock,
  visualsBlock,
} from "@/server/services/answer-blocks";
import type { ProjectBrief } from "@/server/services/project-brief";
import { leadSection, readIntent, SECTION_ORDER, sectionQuestion, type Intent, type Section } from "./intent";
import { evaluate, findNamedProjects, readCriteria, type Criterion, type LibraryEntry, type Scored } from "./match";
import { closeProjectNames, withName } from "./near-names";
import { projectText } from "./story";
import { closestFollowUps, focusFollowUps, listFollowUps, searchText, starterFollowUps } from "./text";

/** What the preview will say, before cards are built from the database. */
export interface Reply {
  verdict: AnswerVerdict | null;
  criteria?: AnswerCriterion[];
  /** Cards to build, best first. */
  cards: { slug: string; why: string }[];
  /** Records used when the answer has no cards (an answer about one project). */
  records: AnswerRecord[];
  blocks: AnswerBlock[];
  text: string;
}

export type Route =
  | { kind: "focus"; entry: LibraryEntry; sections: Section[] }
  | { kind: "choices"; entries: LibraryEntry[]; section: Section }
  | { kind: "screens"; criteria: Criterion[]; terms: string[] }
  | { kind: "search"; question: string; criteria: Criterion[]; terms: string[]; intent: Intent };

const CARD_LIMIT = 6;

/**
 * Which kind of answer a question needs: one project (named, or "it" from the
 * last turn), a choice between several, screens across projects, or a search
 * of the library.
 */
export function routeQuestion(question: string, history: readonly AskHistoryTurn[], library: readonly LibraryEntry[], catalog: TagCatalog): Route {
  const intent = readIntent(question);
  const named = findNamedProjects(question, library);
  const section = leadSection(intent.sections);
  const { criteria, terms } = readCriteria(question, catalog, library);

  if (named.length === 1 && named[0]) return { kind: "focus", entry: named[0], sections: intent.sections };
  if (named.length > 1 && intent.sections.length > 0) return { kind: "choices", entries: named, section };

  // "Who worked on it?": the project the last answer showed, or a choice when it showed several.
  const refersBack = named.length === 0 && (intent.pronoun || (intent.sections.length > 0 && criteria.length === 0));
  const earlier = history.at(-1)?.projects ?? [];
  if (refersBack && earlier.length > 0) {
    const entries = earlier.flatMap((slug) => library.filter((entry) => entry.project.slug === slug));
    if (entries.length === 1 && entries[0]) return { kind: "focus", entry: entries[0], sections: intent.sections };
    if (entries.length > 1) return { kind: "choices", entries, section };
  }
  // "Show me onboarding screens from healthcare apps": the screens themselves, not a list of projects.
  if (intent.sections.length === 1 && intent.sections[0] === "visuals") return { kind: "screens", criteria, terms };
  return { kind: "search", question, criteria, terms, intent };
}

// Each part of a project answer, and the record fields whose absence it should admit to.
const SECTION_BLOCKS: Record<Section, { blocks: AnswerBlock["kind"][]; gaps: string[] }> = {
  client_safe: { blocks: ["brief"], gaps: ["client-safe summary"] },
  build: { blocks: ["deliverables", "team", "links"], gaps: ["services", "what we did", "outcomes", "team"] },
  team: { blocks: ["team"], gaps: ["designers", "account manager", "team", "delivered to"] },
  scope: { blocks: ["scope", "visuals"], gaps: ["flows", "AI features", "personas", "challenge", "visuals"] },
  links: { blocks: ["links"], gaps: ["Figma files", "prototype", "live link", "case study", "Drive folder"] },
  visuals: { blocks: ["visuals"], gaps: ["visuals"] },
  brief: { blocks: ["brief", "scope", "deliverables", "team", "links", "visuals"], gaps: [] },
};

// What was asked leads, and the screens support it.
const BLOCK_ORDER: AnswerBlock["kind"][] = ["brief", "scope", "deliverables", "team", "links", "visuals"];
// "Everything about X": screens straight after the summary, the strongest proof and the first thing sales reaches for.
const EVERYTHING_ORDER: AnswerBlock["kind"][] = ["brief", "visuals", "scope", "deliverables", "team", "links"];

/** The answer about one project: its lead sentence, the blocks the question asked for, and what's missing. */
export function focusReply(brief: ProjectBrief, asked: readonly Section[]): Reply {
  const sections = SECTION_ORDER.filter((section) => (asked.length > 0 ? asked : ["brief"]).includes(section));
  const lead = leadSection(sections);
  const clientSafe = sections.includes("client_safe");
  const kinds = new Set(sections.flatMap((section) => SECTION_BLOCKS[section].blocks));
  // A client-safe answer shows the public text only: no team or links that would name the client.
  if (clientSafe) for (const kind of ["team", "links", "deliverables", "scope", "visuals"] as const) kinds.delete(kind);

  const build: Record<string, () => AnswerBlock | null> = {
    brief: () => briefBlock(brief, { clientSafe }),
    scope: () => scopeBlock(brief),
    deliverables: () => deliverablesBlock(brief),
    team: () => teamBlock(brief),
    links: () => linksBlock(brief),
    visuals: () => visualsBlock(brief),
  };
  // Shown top to bottom in reading order, whatever order the question asked in.
  const order = sections.includes("brief") ? EVERYTHING_ORDER : BLOCK_ORDER;
  const blocks = order.filter((kind) => kinds.has(kind)).flatMap((kind) => build[kind]?.() ?? []);

  const gapsFor = sections.some((section) => section === "brief") ? brief.missing : sections.flatMap((section) => SECTION_BLOCKS[section].gaps);
  const missing = brief.missing.filter((field) => gapsFor.includes(field));
  const notRecorded = notRecordedBlock({ ...brief, missing }, { logged: false });
  const followUps = focusFollowUps(sections, brief);

  return {
    verdict: null,
    cards: [],
    records: [{ slug: brief.slug, name: brief.name }],
    blocks: [...blocks, ...(notRecorded ? [notRecorded] : []), { kind: "follow_ups", questions: followUps }],
    text: projectText(lead, brief, blocks.map((block) => block.kind)),
  };
}

export function choicesReply(entries: readonly LibraryEntry[], section: Section): Reply {
  return {
    verdict: null,
    cards: [],
    records: [],
    blocks: [
      {
        kind: "choices",
        prompt: "Which project do you mean?",
        options: entries.slice(0, 6).map(({ project }) => ({ label: project.name, question: sectionQuestion(section, project.name) })),
      },
    ],
    text: "**Which project do you mean?** Pick one below, or type its name.",
  };
}

const URL_FILTER: Partial<Record<string, keyof ProjectFilters>> = {
  industry: "industry",
  product_types: "product_type",
  ai_features: "ai_feature",
  flows: "flow",
  business_model: "business_model",
};

/** A Projects grid link showing the same matches, when the grid's filters can express the question. */
function seeAllHref(criteria: readonly Criterion[]): string | null {
  const filters: Record<string, string | number> = {};
  for (const criterion of criteria) {
    if (criterion.kind === "year") filters.year = criterion.year;
    else if (criterion.kind === "tag" && criterion.keys.length === 1 && URL_FILTER[criterion.list] && criterion.keys[0]) {
      filters[URL_FILTER[criterion.list] as string] = criterion.keys[0];
    } else return null;
  }
  return Object.keys(filters).length > 0 ? projectSearchHref(filters as ProjectFilters) : null;
}

/** A card's line for a full match: what the project is, since the tags it matched are on the card already. */
const what = (item: Scored) => clip(item.entry.project.summary, 160);

function topIndustries(library: readonly LibraryEntry[], catalog: TagCatalog): string[] {
  const counts = new Map<string, number>();
  for (const { project } of library) counts.set(project.industry, (counts.get(project.industry) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([key]) => tagLabel(catalog.industry, key));
}

/** When a question names a Notion-imported draft that isn't approved yet. */
export function unavailableNotionReply(name: string): Reply {
  return {
    verdict: null,
    cards: [],
    records: [],
    blocks: [],
    text: `**This article is not available.** “${name}” is in Notion but hasn't been approved into the library yet.`,
  };
}

/** Yes / Partly / No over the whole library, with the closest match when nothing fits. */
export function searchReply(route: Extract<Route, { kind: "search" }>, library: readonly LibraryEntry[], catalog: TagCatalog): Reply {
  const { criteria, terms, intent } = route;
  const empty = { cards: [], records: [], criteria: undefined };
  if (criteria.length === 0) {
    return { ...empty, verdict: null, blocks: [{ kind: "follow_ups", questions: starterFollowUps(topIndustries(library, catalog)) }], text: searchText({ kind: "unclear" }) };
  }

  const { full, partial, closest } = evaluate(library, criteria);
  const cardsOf = (items: Scored[], label: (item: Scored) => string) =>
    items.slice(0, CARD_LIMIT).map((item) => ({ slug: item.entry.project.slug, why: label(item) }));

  if (full.length > 0) {
    const href = seeAllHref(criteria);
    return {
      ...empty,
      verdict: intent.asksList ? null : "yes",
      cards: cardsOf(full, what),
      blocks: [
        {
          kind: "project_list",
          slugs: full.slice(0, CARD_LIMIT).map((item) => item.entry.project.slug),
          total: full.length,
          ...(href && { see_all: { label: `See all ${full.length} in Projects`, href } }),
        },
        { kind: "follow_ups", questions: listFollowUps(full.map((item) => item.entry.project.name)) },
      ],
      text: searchText({ kind: intent.asksList ? "list" : "yes", criteria, entries: full.map((item) => item.entry) }),
    };
  }

  if (partial.length > 0) {
    const met = criteria.filter((criterion) => criterion.kind !== "word");
    const missing = criteria.filter((criterion) => criterion.kind === "word");
    return {
      ...empty,
      verdict: "partly",
      criteria: [...met.map((c) => ({ label: c.label, met: true })), ...missing.map((c) => ({ label: c.label, met: false }))],
      cards: cardsOf(partial, (item) => `${clip(item.entry.project.summary, 120)} Nothing in it mentions ${listPhrase(item.missed.map((c) => `“${c.label}”`))}.`),
      blocks: [
        { kind: "project_list", slugs: partial.slice(0, CARD_LIMIT).map((item) => item.entry.project.slug), total: partial.length },
        { kind: "follow_ups", questions: closestFollowUps(partial[0]?.entry.project.name, met) },
      ],
      text: searchText({ kind: "partly", met, missing, entries: partial.map((item) => item.entry) }),
    };
  }

  const scope: AnswerBlock = { kind: "search_scope", terms: terms.slice(0, 8), checked: library.length };
  if (closest) {
    const { project } = closest.entry;
    const match = closestMatchBlock(project, { covers: closest.met.map((c) => c.label), missing: closest.missed.map((c) => c.label) });
    // A broader question to try: what the closest match does cover, or failing that its industry.
    const hardMet = closest.met.filter((criterion) => criterion.kind !== "word");
    const broader: Criterion[] =
      hardMet.length > 0 ? hardMet : [{ kind: "tag", list: "industry", keys: [project.industry], label: tagLabel(catalog.industry, project.industry) }];
    return {
      ...empty,
      verdict: intent.asksList ? null : "no",
      // The callout below says what it covers; the card says what the project is.
      cards: [{ slug: project.slug, why: what(closest) }],
      blocks: [
        { kind: "project_list", heading: "Closest match", slugs: [project.slug], total: 1 },
        ...(match ? [match] : []),
        scope,
        { kind: "follow_ups", questions: closestFollowUps(project.name, broader) },
      ],
      text: searchText({ kind: "no", criteria, closest: { entry: closest.entry, covers: closest.met, missing: closest.missed } }),
    };
  }

  // Nothing matched, but a word nearly names a project: most likely a typo, so offer the name, not a dead end.
  const near = closeProjectNames(route.question, library)[0];
  if (near) {
    const { name } = near.entry.project;
    return {
      ...empty,
      verdict: null,
      blocks: [scope, { kind: "follow_ups", questions: [withName(route.question, near.typed, name), ...starterFollowUps(topIndustries(library, catalog))].slice(0, 3) }],
      text: searchText({ kind: "near_name", typed: near.typed, name }),
    };
  }

  return {
    ...empty,
    verdict: intent.asksYesNo ? "no" : null,
    blocks: [scope, { kind: "follow_ups", questions: starterFollowUps(topIndustries(library, catalog)) }],
    text: searchText({ kind: "zero", criteria }),
  };
}
