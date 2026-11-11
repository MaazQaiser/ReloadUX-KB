import { AI_FEATURE, FLOW, PRODUCT_TYPE, SERVICE, SERVICE_ORDER, SPOKEN_TAGS } from "@/lib/constants";
import { formatMonthYear, formatWeeks } from "@/lib/format";
import { listPhrase } from "@/lib/list-phrase";
import type { Metric } from "@/schemas/common";

/**
 * Record facts as people say them (docs/voice/answer-persona.md §5): tags
 * become words, a/an follows the sound, dates and results read naturally.
 * Every phrase is built from record values only.
 */

const LISTS = { product_types: PRODUCT_TYPE, services: SERVICE, ai_features: AI_FEATURE, flows: FLOW } as const;
type SpokenList = keyof typeof LISTS;

/** A tag's spoken form from its key, or the label itself for values without one (and admin-added ones). */
export function spokenKey(list: SpokenList, key: string, label: string): string {
  const spoken: Readonly<Record<string, string>> = SPOKEN_TAGS[list];
  return spoken[key] ?? label;
}

/** The same, from a display label, as a brief carries them. */
export function spoken(list: SpokenList, label: string): string {
  const labels: Readonly<Record<string, string>> = LISTS[list].labels;
  const key = Object.keys(labels).find((candidate) => labels[candidate] === label);
  return key ? spokenKey(list, key, label) : label;
}

// Acronyms said letter by letter that start with a vowel sound: "an HR", "an MBA"; "a UX", "a B2B".
const VOWEL_LETTERS = new Set("AEFHILMNORSX");

/** "a" or "an" by how the phrase sounds, not how it's spelt. */
export function article(phrase: string): "a" | "an" {
  const word = phrase.trim().split(/[\s/-]/)[0] ?? "";
  if (/^[A-Z0-9]{2,}$/.test(word)) return VOWEL_LETTERS.has(word[0] ?? "") ? "an" : "a";
  if (/^(one|once|uni|use|usa|usu|ute|euro)/i.test(word) || /^u[^aeiou][aeiou]/i.test(word)) return "a";
  if (/^(hour|honest|honou?r|heir)/i.test(word)) return "an";
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

export const withArticle = (phrase: string) => `${article(phrase)} ${phrase}`;

/** "web app" → "web apps", "brand identity" → "brand identities". */
export function plural(noun: string): string {
  if (/[^aeiou]y$/i.test(noun)) return `${noun.slice(0, -1)}ies`;
  if (/(s|x|ch|sh)$/i.test(noun)) return `${noun}es`;
  return `${noun}s`;
}

/** Product types as nouns, with "iOS app" and "Android app" read together as "iOS and Android app". */
export function productNouns(labels: readonly string[]): string[] {
  const nouns = labels.map((label) => spoken("product_types", label));
  const ios = SPOKEN_TAGS.product_types.mobile_app_ios;
  const android = SPOKEN_TAGS.product_types.mobile_app_android;
  if (!nouns.includes(ios) || !nouns.includes(android)) return nouns;
  return nouns.flatMap((noun) => (noun === ios ? ["iOS and Android app"] : noun === android ? [] : [noun]));
}

/** "an education web app and dashboard", "a fintech iOS and Android app"; an industry of "other" is left out. */
export function productPhrase(productTypes: readonly string[], industry?: string): string {
  const nouns = productNouns(productTypes);
  const kind = industry && industry !== "other" ? `${industry} ` : "";
  const what = `${kind}${nouns.length > 0 ? listPhrase(nouns) : "project"}`;
  return withArticle(what);
}

/** A record's text with its first letter lowered, unless that word is an acronym or a name-like capital run ("HR manager"). */
export function lowerFirst(text: string): string {
  return /^[A-Z][a-z]/.test(text) ? `${text[0]?.toLowerCase()}${text.slice(1)}` : text;
}

/** "an international applicant and an admissions officer": personas as the archetypes they are, at most three. */
export function personasPhrase(personas: readonly string[]): string {
  const shown = personas.slice(0, 3).map((persona) => withArticle(lowerFirst(persona.trim())));
  const more = personas.length - shown.length;
  return more > 0 ? `${shown.join(", ")} and ${more} more` : listPhrase(shown);
}

/** How far our part ran: "from research to front-end code" for four or more services, else the services themselves. */
export function servicesSpan(services: readonly string[]): string | null {
  if (services.length === 0) return null;
  const order: readonly string[] = SERVICE_ORDER.map((key) => SERVICE.labels[key]);
  const known = [...services].sort((a, b) => rank(order, a) - rank(order, b));
  if (services.length < 4) return listPhrase(known);
  return `from ${known[0]} to ${known.at(-1)}`;
}

const rank = (order: readonly string[], label: string) => {
  const index = order.indexOf(label);
  return index === -1 ? order.length : index;
};

/** "62% fewer status emails · 48% less review time per file". */
export function metricsLine(metrics: readonly Metric[], max = 3): string {
  return metrics
    .slice(0, max)
    .map((metric) => `${metric.value} ${metric.label}`)
    .join(" · ");
}

/** When it happened, by status: "delivered in June 2025 after 24 weeks", "in progress since August 2026". */
export function whenPhrase({
  status,
  year,
  start_date,
  delivery_date,
  duration_weeks,
}: {
  status: string;
  year?: number;
  start_date?: Date;
  delivery_date?: Date;
  duration_weeks?: number;
}): string {
  const weeks = duration_weeks ? ` after ${formatWeeks(duration_weeks)}` : "";
  if (status === "delivered") {
    if (delivery_date) return `delivered in ${formatMonthYear(delivery_date)}${weeks}`;
    return year ? `delivered in ${year}` : "delivered";
  }
  if (status === "ongoing") return start_date ? `in progress since ${formatMonthYear(start_date)}` : "in progress";
  return start_date ? `${status}, started ${formatMonthYear(start_date)}` : status;
}

/** "1 person", "9 people", "2 screens". */
export function count(n: number, one: string, many = plural(one)): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** A name marked "(former)" belongs to someone who has left reloadux. */
export const isFormer = (name: string) => name.endsWith("(former)");
export const plainName = (name: string) => name.replace(/\s*\(former\)$/, "");
