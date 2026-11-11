import { escapeRegExp } from "@/lib/regex";
import { tagLabel, type TagCatalog } from "@/lib/tag-catalog";
import type { Project } from "@/schemas/project";

/**
 * Deterministic matching for the preview: tags named in the question (with a
 * few everyday aliases), people, a delivery year, and any words left over.
 * Each becomes a criterion a project meets or misses, so the reply can say
 * Yes, Partly or No and show exactly what matched.
 */

export interface LibraryEntry {
  project: Project;
  /** Everyone on the project, by name: lead, designers, account manager and team. */
  people: string[];
  /** The lead designer, by name, for "which projects did Sara lead?". */
  lead?: string;
  /** The lead designer has left reloadux, so an answer doesn't send people to ask them. */
  leadLeft?: boolean;
}

const TAG_LISTS = ["industry", "product_types", "services", "ai_features", "business_model", "flows"] as const;
type TagList = (typeof TAG_LISTS)[number];

export type Criterion =
  | { kind: "tag"; list: TagList; keys: string[]; label: string }
  | { kind: "person"; name: string; label: string; lead?: boolean }
  | { kind: "year"; year: number; label: string }
  | { kind: "word"; word: string; label: string };

/** Everyday words for tag values. Each phrase maps to the keys it means. */
const ALIASES: Partial<Record<TagList, Record<string, string[]>>> = {
  industry: {
    edtech: ["education"],
    educational: ["education"],
    "e-learning": ["education"],
    learning: ["education"],
    health: ["healthcare"],
    medical: ["healthcare"],
    finance: ["fintech"],
    financial: ["fintech"],
    banking: ["fintech"],
    ecommerce: ["ecommerce"],
    retail: ["ecommerce"],
    "human resources": ["hr"],
    hrms: ["hr"],
    law: ["legal"],
  },
  product_types: {
    "mobile app": ["mobile_app_ios", "mobile_app_android", "cross_platform_app"],
    ios: ["mobile_app_ios"],
    android: ["mobile_app_android"],
    "web platform": ["web_app"],
    portal: ["web_app"],
    "admin panel": ["dashboard"],
    "component library": ["design_system"],
  },
  ai_features: {
    "ai features": ["chatbot", "conversational_ai", "agentic_workflow", "ai_onboarding", "content_generation", "recommendations", "ai_search"],
    ai: ["chatbot", "conversational_ai", "agentic_workflow", "ai_onboarding", "content_generation", "recommendations", "ai_search"],
    conversational: ["conversational_ai"],
    agentic: ["agentic_workflow"],
    personalised: ["recommendations"],
    personalized: ["recommendations"],
  },
  flows: { "sign up": ["signup"], "sign-up": ["signup"], registration: ["signup"], posting: ["content_creation"], reports: ["reporting"] },
};

/** Words that carry no meaning for matching: question words, verbs of making, and generic nouns. */
export const STOP_WORDS = new Set(
  (
    "a an the and or of for to in on at by with from about as is are was were be been being it its this that these those them they " +
    "we us our you your i me my have has had do does did done any anything some something ever every all other similar " +
    "build built building make made design designed designing create created work worked working deliver delivered " +
    "project projects app apps application applications platform platforms product products solution solutions tool tools " +
    "system systems thing things kind kinds type types sort one ones teams team client clients company companies " +
    "flow flows feature features screen screens page pages designs " +
    "show tell give list which what who how many much there here please can could would should need want like just " +
    "also yet already more most details detail everything know find look looking get got new old good best"
  ).split(" "),
);

interface Hit {
  start: number;
  end: number;
  list: TagList;
  keys: string[];
  label: string;
}

function phraseHits(text: string, phrase: string): { start: number; end: number }[] {
  const pattern = new RegExp(`(^|[^a-z0-9])(${escapeRegExp(phrase.toLowerCase())}s?)(?=$|[^a-z0-9])`, "g");
  return [...text.matchAll(pattern)].map((match) => {
    const start = (match.index ?? 0) + (match[1]?.length ?? 0);
    return { start, end: start + (match[2]?.length ?? 0) };
  });
}

/** Tag hits, dropping any inside a longer hit ("AI onboarding" over "onboarding") or repeating an earlier list's span. */
function tagHits(text: string, catalog: TagCatalog): Hit[] {
  const hits: Hit[] = [];
  for (const list of TAG_LISTS) {
    const phrases = new Map<string, string[]>();
    for (const key of catalog[list].keys) {
      if (key !== "none") phrases.set(tagLabel(catalog[list], key).toLowerCase(), [key]);
    }
    for (const [phrase, keys] of Object.entries(ALIASES[list] ?? {})) phrases.set(phrase, keys);
    for (const [phrase, keys] of phrases) {
      for (const span of phraseHits(text, phrase)) hits.push({ ...span, list, keys, label: phrase });
    }
  }
  return hits.filter(
    (hit, index) =>
      !hits.some(
        (other, otherIndex) =>
          other !== hit &&
          other.start <= hit.start &&
          other.end >= hit.end &&
          (other.end - other.start > hit.end - hit.start || otherIndex < index),
      ),
  );
}

/** Display label for a tag criterion: the catalog label when one key, else the phrase as asked. */
function tagCriteria(hits: Hit[], catalog: TagCatalog): Criterion[] {
  return TAG_LISTS.flatMap((list) => {
    const listHits = hits.filter((hit) => hit.list === list);
    if (listHits.length === 0) return [];
    const keys = [...new Set(listHits.flatMap((hit) => hit.keys))];
    const labels = [...new Set(listHits.map((hit) => (hit.keys.length === 1 ? tagLabel(catalog[list], hit.keys[0] ?? "") : hit.label)))];
    // Within one list, any value counts: "HR or legal".
    return [{ kind: "tag" as const, list, keys, label: labels.join(" or ") }];
  });
}

const nameRegex = (name: string) => new RegExp(`(^|[^a-z0-9])${escapeRegExp(name.toLowerCase())}(?=$|[^a-z0-9])`);

/** Projects named in the question, by full name or by slug read as words. */
export function findNamedProjects(question: string, library: readonly LibraryEntry[]): LibraryEntry[] {
  const text = question.toLowerCase();
  return library.filter(({ project }) => nameRegex(project.name).test(text) || nameRegex(project.slug.replace(/-/g, " ")).test(text));
}

export interface ReadCriteria {
  criteria: Criterion[];
  /** Everything checked, for "what I searched". */
  terms: string[];
}

/** Every criterion in a question, given the names already used up by project names. */
export function readCriteria(question: string, catalog: TagCatalog, library: readonly LibraryEntry[]): ReadCriteria {
  let text = question.toLowerCase();
  for (const { project } of findNamedProjects(question, library)) text = text.replace(nameRegex(project.name), " ");

  const hits = tagHits(text, catalog);
  const criteria: Criterion[] = tagCriteria(hits, catalog);
  for (const hit of hits) text = `${text.slice(0, hit.start)}${" ".repeat(hit.end - hit.start)}${text.slice(hit.end)}`;

  // "Which projects did Sara lead?" asks about the lead designer, not anyone on the team.
  const asksLead = /\b(lead|leads|led|leading)\b/.test(text);
  if (asksLead) text = text.replace(/\b(lead|leads|led|leading)\b/g, " ");
  const people = [...new Set(library.flatMap((entry) => entry.people))];
  for (const name of people) {
    const first = name.split(" ")[0] ?? name;
    const pattern = nameRegex(name).test(text) ? nameRegex(name) : first.length >= 3 && nameRegex(first).test(text) ? nameRegex(first) : null;
    if (!pattern || criteria.some((criterion) => criterion.kind === "person" && criterion.name === name)) continue;
    criteria.push({ kind: "person", name, label: name, ...(asksLead && { lead: true }) });
    text = text.replace(pattern, " ");
  }

  const year = /\b(20\d{2})\b/.exec(text)?.[1];
  if (year) {
    criteria.push({ kind: "year", year: Number(year), label: `delivered in ${year}` });
    text = text.replace(year, " ");
  }

  const words = (text.match(/[a-z0-9][a-z0-9'-]*/g) ?? [])
    // "we've" → "we", "Sara's" → "sara": the part before an apostrophe carries the meaning.
    .map((word) => word.replace(/'.*$/, ""))
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word) && !/^\d+$/.test(word));
  for (const word of [...new Set(words)]) {
    // Shown as the person typed it ("VR", not "vr").
    const typed = new RegExp(`(?<![a-z0-9])${escapeRegExp(word)}`, "i").exec(question)?.[0] ?? word;
    criteria.push({ kind: "word", word, label: typed });
  }

  return { criteria, terms: criteria.map((criterion) => criterion.label) };
}

export function wordPattern(word: string): RegExp {
  // A rough stem, so "dashboards" finds "dashboard" and "clinics" finds "clinic".
  const stem = word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(stem)}`);
}

export function meets(entry: LibraryEntry, criterion: Criterion): boolean {
  const { project } = entry;
  switch (criterion.kind) {
    case "tag": {
      const values: readonly string[] = criterion.list === "industry" ? [project.industry] : project[criterion.list];
      return criterion.keys.some((key) => values.includes(key));
    }
    case "person":
      return criterion.lead ? entry.lead === criterion.name : entry.people.includes(criterion.name);
    case "year":
      return project.delivery_date?.getUTCFullYear() === criterion.year;
    case "word":
      return wordPattern(criterion.word).test((project.search_text ?? `${project.name}\n${project.summary}`).toLowerCase());
  }
}

export interface Scored {
  entry: LibraryEntry;
  met: Criterion[];
  missed: Criterion[];
}

const newestFirst = (a: Scored, b: Scored) =>
  (b.entry.project.delivery_date?.getTime() ?? 0) - (a.entry.project.delivery_date?.getTime() ?? 0) ||
  a.entry.project.name.localeCompare(b.entry.project.name);

export interface Evaluation {
  /** Projects meeting every criterion, newest delivery first. */
  full: Scored[];
  /** Projects meeting every tag, person and year criterion but missing some words. */
  partial: Scored[];
  /** The best project that meets anything at all, when nothing meets everything. */
  closest: Scored | null;
}

export function evaluate(library: readonly LibraryEntry[], criteria: readonly Criterion[]): Evaluation {
  const scored = library.map((entry): Scored => {
    const met = criteria.filter((criterion) => meets(entry, criterion));
    return { entry, met, missed: criteria.filter((criterion) => !met.includes(criterion)) };
  });
  const full = scored.filter((item) => item.missed.length === 0).sort(newestFirst);
  const hasHard = criteria.some((criterion) => criterion.kind !== "word");
  const partial = hasHard
    ? scored
        .filter((item) => item.met.length > 0 && item.missed.every((criterion) => criterion.kind === "word"))
        .sort((a, b) => b.met.length - a.met.length || newestFirst(a, b))
    : [];
  // A closest match must cover at least half of what was asked; one stray word ("office") isn't close.
  const ranked = scored
    .filter((item) => item.met.length > 0 && item.met.length * 2 >= criteria.length)
    .sort((a, b) => b.met.length - a.met.length || newestFirst(a, b));
  return { full, partial: full.length > 0 ? [] : partial, closest: full.length > 0 ? null : (ranked[0] ?? null) };
}
