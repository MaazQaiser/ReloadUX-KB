import { listPhrase } from "@/lib/list-phrase";
import type { ProjectBrief } from "@/server/services/project-brief";
import { sectionQuestion, type Section } from "./intent";
import type { Criterion, LibraryEntry } from "./match";
import { plural, spokenKey, withArticle } from "./phrases";
import { leadsOf, startWith } from "./pointers";

/**
 * The preview's search sentences and follow-ups. Every fact in them comes from
 * a record or from the question itself, in the voice of
 * docs/voice/answer-persona.md; answers about one project are in story.ts.
 */

export { listPhrase };

/**
 * The question's criteria in its own words, for follow-up questions the preview
 * reads back: "healthcare checkout projects", "fintech projects with Sara Malik".
 */
export function questionPhrase(criteria: readonly Criterion[], count?: number): string {
  const tags = criteria.filter((criterion) => criterion.kind === "tag").map((criterion) => criterion.label);
  return [...tags, count === 1 ? "project" : "projects", ...peopleYearsWords(criteria)].join(" ");
}

function peopleYearsWords(criteria: readonly Criterion[]): string[] {
  const people = criteria.flatMap((criterion) => (criterion.kind === "person" && !criterion.lead ? [criterion.label] : []));
  const leads = criteria.flatMap((criterion) => (criterion.kind === "person" && criterion.lead ? [criterion.label] : []));
  const years = criteria.flatMap((criterion) => (criterion.kind === "year" ? [criterion.label] : []));
  const words = criteria.flatMap((criterion) => (criterion.kind === "word" ? [criterion.label] : []));
  return [
    ...(leads.length > 0 ? [`led by ${listPhrase(leads)}`] : []),
    ...(people.length > 0 ? [`with ${listPhrase(people)}`] : []),
    ...years,
    ...(words.length > 0 ? [`mentioning “${words.join(" ")}”`] : []),
  ];
}

type TagCriterion = Extract<Criterion, { kind: "tag" }>;

/** One tag criterion as words: its spoken form for a single value, its label for "HR or legal". */
function said(criterion: TagCriterion, list: "product_types" | "services" | "ai_features" | "flows"): string {
  const key = criterion.keys[0];
  return criterion.keys.length === 1 && key ? spokenKey(list, key, criterion.label) : criterion.label;
}

/**
 * The criteria as a sentence says them (docs/voice/answer-persona.md §5): "education projects",
 * "fintech iOS apps", "healthcare projects with a chatbot", "projects led by Sara Malik, delivered in 2025".
 */
export function criteriaPhrase(criteria: readonly Criterion[], count?: number): string {
  const many = count !== 1;
  const tagsIn = (list: TagCriterion["list"]) => criteria.filter((criterion): criterion is TagCriterion => criterion.kind === "tag" && criterion.list === list);
  const adjectives = [...tagsIn("business_model"), ...tagsIn("industry")].map((criterion) => criterion.label);
  const product = tagsIn("product_types")[0];
  const productNoun = product && !product.label.includes(" or ") ? said(product, "product_types") : null;
  const noun = productNoun ? (many ? plural(productNoun) : productNoun) : [...(product ? [product.label] : []), many ? "projects" : "project"].join(" ");
  const features = [
    ...tagsIn("ai_features").map((criterion) => (criterion.keys.length > 1 && /^ai\b/i.test(criterion.label) ? "AI features" : said(criterion, "ai_features"))),
    ...tagsIn("services").map((criterion) => said(criterion, "services")),
    ...tagsIn("flows").map((criterion) => `${said(criterion, "flows")} flows`),
  ];
  return [...adjectives, noun, ...(features.length > 0 ? [`with ${listPhrase(features)}`] : []), ...peopleYearsWords(criteria)].join(" ");
}

/** What the question asked for, as people would say it: "“VR game”", "fintech projects with a chatbot". */
function askedPhrase(criteria: readonly Criterion[]): string {
  const words = criteria.filter((criterion) => criterion.kind === "word");
  return words.length === criteria.length ? `“${words.map((word) => word.label).join(" ")}”` : criteriaPhrase(criteria);
}

const bold = (text: string) => `**${text}**`;
const quoted = (criteria: readonly Criterion[]) => listPhrase(criteria.map((criterion) => `“${criterion.label}”`));
const lines = (parts: readonly (string | null | false | undefined)[]) => parts.filter(Boolean).join("\n\n");

function ndaLine(names: readonly string[], about: string): string | null {
  if (names.length === 0) return null;
  const one = names.length === 1;
  return `${bold("Worth knowing.")} ${listPhrase(names)} ${one ? "is" : "are"} under NDA, so ${about.replace("{its}", one ? "its" : "their")}.`;
}

function startLine(entries: readonly LibraryEntry[]): string | null {
  const start = startWith(entries);
  if (!start) return null;
  return `${bold("Where to start.")} ${bold(start.name)} has the fullest record: ${listPhrase(start.has)}.${start.lead ? ` ${start.lead} led the design.` : ""}`;
}

function leadsLine(entries: readonly LibraryEntry[]): string | null {
  const leads = leadsOf(entries);
  if (leads.length === 0) return null;
  const named = leads.map((lead) => `${lead.name} (${listPhrase(lead.projects)})`);
  return `${bold("Who to ask.")} ${leads.length === 1 ? "The lead designer" : "The lead designers"}: ${listPhrase(named)}.`;
}

/** Why the closest match falls short, clause by clause: what its record doesn't mention, who wasn't on it, when it wasn't delivered. */
function shortOf(missing: readonly Criterion[]): string {
  const mentions = missing.filter((criterion) => criterion.kind === "word" || criterion.kind === "tag");
  const clauses = [
    mentions.length > 0 && `nothing in its record mentions ${quoted(mentions)}`,
    ...missing.flatMap((criterion) => (criterion.kind === "person" ? [`${criterion.name} isn't on its team`] : [])),
    ...missing.flatMap((criterion) => (criterion.kind === "year" ? [`it wasn't ${criterion.label}`] : [])),
  ].filter((clause): clause is string => Boolean(clause));
  return listPhrase(clauses);
}

/** What the closest match does share: "a gaming project", "a fintech project that mentions “budget”", "which mentions “game”". */
function sharedOf(covers: readonly Criterion[]): string {
  const words = covers.filter((criterion) => criterion.kind === "word");
  const rest = covers.filter((criterion) => criterion.kind !== "word");
  if (rest.length === 0) return words.length > 0 ? `, which mentions ${quoted(words)}` : "";
  return `, ${withArticle(criteriaPhrase(rest, 1))}${words.length > 0 ? ` that mentions ${quoted(words)}` : ""}`;
}

export type SearchOutcome =
  | { kind: "yes" | "list"; criteria: readonly Criterion[]; entries: readonly LibraryEntry[] }
  | { kind: "partly"; met: readonly Criterion[]; missing: readonly Criterion[]; entries: readonly LibraryEntry[] }
  | { kind: "no"; criteria: readonly Criterion[]; closest: { entry: LibraryEntry; covers: readonly Criterion[]; missing: readonly Criterion[] } }
  | { kind: "zero"; criteria: readonly Criterion[] }
  | { kind: "near_name"; typed: string; name: string }
  | { kind: "unclear" };

const ndaNames = (entries: readonly LibraryEntry[]) => entries.filter((entry) => entry.project.nda).map((entry) => entry.project.name);

/**
 * The brief above a search answer (docs/voice/answer-persona.md §6). The badge
 * shows Yes, Partly or No and the cards list the projects, so the text says
 * what was found, where to start, who to ask and what to watch for.
 */
export function searchText(outcome: SearchOutcome): string {
  switch (outcome.kind) {
    case "yes":
    case "list": {
      const { entries } = outcome;
      const total = entries.length;
      const found = `${total} ${criteriaPhrase(outcome.criteria, total)}`;
      const only = entries[0];
      return lines([
        total === 1 && only ? `${bold(found)}: ${only.project.name}.` : `${bold(found)}, newest first.`,
        total === 1 ? leadsLine(entries) : startLine(entries),
        ndaLine(ndaNames(entries), "use {its} client-safe summary outside the team"),
      ]);
    }
    case "partly": {
      const { entries } = outcome;
      return lines([
        bold(`We've built ${entries.length} ${criteriaPhrase(outcome.met, entries.length)}, but none of the records mention ${quoted(outcome.missing)}.`),
        leadsLine(entries),
        ndaLine(ndaNames(entries), "use {its} client-safe summary outside the team"),
      ]);
    }
    case "no": {
      const { entry, covers, missing } = outcome.closest;
      const lead = entry.lead && !entry.leadLeft ? `${bold("Who to ask.")} ${entry.lead} led ${entry.project.name}'s design.` : null;
      return lines([
        bold(`Nothing we've built matches ${askedPhrase(outcome.criteria)}.`),
        `The closest is ${bold(entry.project.name)}${sharedOf(covers)}, but ${shortOf(missing)}.`,
        lead,
      ]);
    }
    case "zero": {
      const outOfScope = outcome.criteria.every((criterion) => criterion.kind === "word");
      return lines([
        `${bold(`Nothing we've built matches ${askedPhrase(outcome.criteria)}`)}, and nothing comes close.`,
        outOfScope
          ? "I only know reloadux's past projects: what we built, for whom, who worked on them and where the files are."
          : "Try a broader question; there are a few below.",
      ]);
    }
    case "near_name":
      return `${bold(`I don't have a project called “${outcome.typed}”.`)} Did you mean ${bold(outcome.name)}?`;
    case "unclear":
      return `${bold("I couldn't tell what to look for.")} Ask about an industry, a kind of product, a person or a project name, or try one of the questions below.`;
  }
}

/** Up to three follow-ups for a project answer: the parts not shown yet, then similar work. */
export function focusFollowUps(shown: readonly Section[], brief: ProjectBrief): string[] {
  const next: Section[] = ["team", "build", "links", ...(brief.public_summary ? (["client_safe"] as const) : []), "scope", "visuals"];
  const questions = next.filter((section) => !shown.includes(section)).slice(0, 2).map((section) => sectionQuestion(section, brief.name));
  return [...questions, `Have we built other ${brief.industry} projects?`];
}

/** Follow-ups for a list: open the first, see who built it, and look at the second. */
export function listFollowUps(names: readonly string[]): string[] {
  const [first, second] = names;
  if (!first) return [];
  return [sectionQuestion("brief", first), sectionQuestion("team", first), ...(second ? [sectionQuestion("build", second)] : [])];
}

/** Follow-ups when nothing matched: the closest record, and the question without what's missing. */
export function closestFollowUps(closest: string | undefined, broader: readonly Criterion[]): string[] {
  const hard = broader.filter((criterion) => criterion.kind !== "word");
  return [...(closest ? [sectionQuestion("brief", closest)] : []), ...(hard.length > 0 ? [`Have we built any ${questionPhrase(hard)}?`] : [])];
}

/** When the question couldn't be read: suggest questions the library can answer. */
export function starterFollowUps(industries: readonly string[]): string[] {
  return industries.slice(0, 3).map((industry) => `Have we built any ${industry} projects?`);
}
