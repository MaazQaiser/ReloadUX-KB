import { listPhrase } from "@/lib/list-phrase";
import type { ProjectBrief } from "@/server/services/project-brief";
import { sectionQuestion, type Section } from "./intent";
import type { Criterion } from "./match";
import { count, plural, spokenKey } from "./phrases";

/**
 * The preview's sentences. Every fact in them comes from a record or from
 * the question itself; the shape follows the answer rules: verdict and
 * limits first, short sentences, no greetings (SPEC rule 6, AI-native §7.3).
 */

export { listPhrase };

const article = (word: string) => (/^[aeiou]/i.test(word) ? "an" : "a");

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

/** What the question asked for, as people would say it: "a “VR game”", "fintech mobile app projects". */
function askedPhrase(criteria: readonly Criterion[]): string {
  const words = criteria.filter((criterion) => criterion.kind === "word");
  return words.length === criteria.length ? `“${words.map((word) => word.label).join(" ")}”` : criteriaPhrase(criteria);
}

const ndaNote = (names: readonly string[]) =>
  names.length === 0 ? "" : ` ${listPhrase(names)} ${names.length === 1 ? "is" : "are"} under NDA, so use the client-safe summary outside the team.`;

export type SearchOutcome =
  | { kind: "yes" | "list"; total: number; criteria: readonly Criterion[]; ndaNames: readonly string[] }
  | { kind: "partly"; total: number; met: readonly Criterion[]; missing: readonly Criterion[]; ndaNames: readonly string[] }
  | { kind: "no"; criteria: readonly Criterion[]; closest: { name: string; covers: readonly Criterion[]; missing: readonly Criterion[] } }
  | { kind: "zero"; criteria: readonly Criterion[]; asksYesNo: boolean }
  | { kind: "near_name"; typed: string; name: string }
  | { kind: "unclear" };

export function searchText(outcome: SearchOutcome): string {
  switch (outcome.kind) {
    case "yes":
      return `Yes. ${outcome.total} ${criteriaPhrase(outcome.criteria, outcome.total)} on record.${ndaNote(outcome.ndaNames)}`;
    case "list":
      return `${outcome.total} ${criteriaPhrase(outcome.criteria, outcome.total)} on record, newest first.${ndaNote(outcome.ndaNames)}`;
    case "partly":
      return `Partly. ${outcome.total} ${criteriaPhrase(outcome.met, outcome.total)} on record, but none mention ${listPhrase(outcome.missing.map((word) => `“${word.label}”`))}.${ndaNote(outcome.ndaNames)}`;
    case "no": {
      const { name, covers, missing } = outcome.closest;
      return `No. Nothing on record matches ${askedPhrase(outcome.criteria)}. The closest is ${name}: it covers ${listPhrase(covers.map((c) => c.label))}, not ${listPhrase(missing.map((c) => c.label))}.`;
    }
    case "zero":
      return `${outcome.asksYesNo ? "No. " : ""}Nothing on record matches ${askedPhrase(outcome.criteria)}, and nothing comes close.`;
    case "near_name":
      return `Nothing on record is called “${outcome.typed}”. Did you mean ${outcome.name}?`;
    case "unclear":
      return "I couldn't tell what to look for. Try an industry, a kind of product, a person or a project name.";
  }
}

function teamSize(brief: ProjectBrief): number {
  const names = [brief.lead_designer, ...brief.designers, brief.account_manager, ...brief.team.flatMap((member) => member.people)];
  return new Set(names.filter(Boolean)).size;
}

/** The lead sentence for an answer about one project, by the section that leads it. */
export function focusText(section: Section, brief: ProjectBrief): string {
  const { name } = brief;
  const nda = brief.nda ? ` ${name} is under NDA: share these details only inside reloadux.` : "";
  switch (section) {
    case "client_safe":
      return brief.public_summary
        ? `Client-safe text for ${name}. It leaves out the client and anything under NDA.`
        : `${name} has no client-safe summary recorded yet, so there's nothing safe to share outside the team.`;
    case "build": {
      const services = brief.services.length > 0 ? `, covering ${listPhrase(brief.services)}` : "";
      return `For ${name} we delivered ${listPhrase(brief.product_types)}${services}. ${count(teamSize(brief), "person", "people")} worked on it.${nda}`;
    }
    case "team": {
      const size = teamSize(brief);
      const lead = brief.lead_designer ? `, with ${brief.lead_designer} leading the design` : "";
      return size === 0 ? `No one is recorded on ${name}'s team yet.` : `${count(size, "person", "people")} worked on ${name}${lead}.${nda}`;
    }
    case "scope":
      return `Here's what ${name} covered.`;
    case "links":
      return brief.links.length > 0 ? `${count(brief.links.length, "link")} on record for ${name}.` : `No links are recorded for ${name} yet.`;
    case "visuals":
      return brief.screens_total > 0 ? `${count(brief.screens_total, "screen")} on record for ${name}.` : `No screens are uploaded for ${name} yet.`;
    case "brief": {
      const client = brief.client_name ? ` for ${brief.client_name}` : "";
      const when =
        brief.status === "ongoing" ? (brief.year ? `, ongoing since ${brief.year}` : ", ongoing") : `, ${brief.status}${brief.year ? ` in ${brief.year}` : ""}`;
      return `${name} is ${article(brief.industry)} ${brief.industry} project${client}${when}.${nda}`;
    }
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
