import "server-only";
import { z } from "zod";

/**
 * Decisions a person made for sheet names the code can't match by itself,
 * keyed by the name as the sheet writes it: an existing project's slug,
 * "new" to draft it as a new project, or "skip".
 */
export const matchDecisionsSchema = z.record(
  z.string().trim().min(1),
  z.union([z.literal("new"), z.literal("skip"), z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a project slug, new or skip")]),
);
export type MatchDecisions = z.infer<typeof matchDecisionsSchema>;

export type Match =
  { kind: "existing"; slug: string; how: "name" | "decision" } | { kind: "new" } | { kind: "skip" } | { kind: "unsure"; candidates: string[] };

export interface ProjectName {
  slug: string;
  name: string;
}

// Words that say where or how a project was sold, not which project it is ("CB - Furgis", "Furgis - Crowdbotics").
const NOISE = new Set(["cb", "crowdbotics"]);

/** A name with case, accents, punctuation and noise words gone: "CB - All Good People" and "All good People - CB" agree. */
export function matchKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !NOISE.has(word))
    .join("");
}

/** The name without a bracketed part: "Lighthouse (PSAV)" also answers to "Lighthouse". */
function keys(name: string): string[] {
  const whole = matchKey(name);
  const bare = matchKey(name.replace(/\([^)]*\)/g, " "));
  return [...new Set([whole, bare].filter(Boolean))];
}

function bigrams(value: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (let i = 0; i < value.length - 1; i++) {
    const pair = value.slice(i, i + 2);
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }
  return counts;
}

/** Dice similarity of two keys, 0 to 1; catches typos like "Excheqr" / "Exchequer". */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const left = bigrams(a);
  const right = bigrams(b);
  let shared = 0;
  for (const [pair, count] of left) shared += Math.min(count, right.get(pair) ?? 0);
  return (2 * shared) / (a.length - 1 + (b.length - 1));
}

const MAX_CANDIDATES = 3;
const MIN_CANDIDATE_SIMILARITY = 0.45;

/**
 * Which project a sheet row is. Only an exact key match is taken on its own;
 * anything looser is listed with candidates for a person to decide, since a
 * wrong match would write one client's details onto another's record.
 */
export function matchProject(sheetName: string, projects: readonly ProjectName[], decisions: MatchDecisions): Match {
  const decision = decisions[sheetName.trim()];
  if (decision === "new") return { kind: "new" };
  if (decision === "skip") return { kind: "skip" };
  if (decision) {
    return projects.some((project) => project.slug === decision) ? { kind: "existing", slug: decision, how: "decision" } : { kind: "unsure", candidates: [] };
  }

  const wanted = keys(sheetName);
  const exact = projects.filter((project) => keys(project.name).some((key) => wanted.includes(key)));
  if (exact.length === 1 && exact[0]) return { kind: "existing", slug: exact[0].slug, how: "name" };

  const scored = projects
    .map((project) => ({
      slug: project.slug,
      score: Math.max(...keys(project.name).flatMap((key) => wanted.map((want) => similarity(key, want)))),
    }))
    .filter((entry) => entry.score >= MIN_CANDIDATE_SIMILARITY)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CANDIDATES);
  return { kind: "unsure", candidates: scored.map((entry) => entry.slug) };
}

/** Edits (insert, delete, change, or swap two neighbouring letters) to turn one word into another. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const at = (i: number, j: number) => rows[i]?.[j] ?? 0;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      const row = rows[i];
      if (row) row[j] = best;
    }
  }
  return at(a.length, b.length);
}

/** One slip in a name of five letters or more: "Shhamir" for "Shahmir", "Jaweria" for "Javeria". */
function isTypo(a: string, b: string): boolean {
  return Math.min(a.length, b.length) >= 5 && editDistance(a, b) <= 1;
}

/**
 * Everyone a sheet or Notion name could mean. Those sources mostly give first
 * names ("Talha", "Shahamir") or partial ones ("Asif hameed") where the library
 * has full ones ("Muhammad Talha", "Muhammad Asif Hameed"), so a name fits the
 * whole name, one of its words, a name made of the same words, or a near
 * spelling; the first rule that finds anyone wins.
 */
export function findPersonMatches(sourceName: string, people: readonly { id: string; name: string }[]): string[] {
  const wanted = matchKey(sourceName);
  if (!wanted) return [];
  const words = (name: string) =>
    name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const sourceWords = words(sourceName);
  const ids = (found: readonly { id: string }[]) => found.map((person) => person.id);
  const within = (inner: string[], outer: string[]) => inner.length > 0 && inner.every((word) => outer.includes(word));

  const rules: ((person: { name: string }) => boolean)[] = [
    (person) => matchKey(person.name) === wanted,
    (person) => words(person.name).includes(wanted),
    // "Asif hameed" in "Muhammad Asif Hameed", or "Shahmir" in "Shahmir haider".
    (person) => within(sourceWords, words(person.name)) || within(words(person.name), sourceWords),
    // Only one slip, and only in longer names: "Amina" isn't "Mina".
    (person) => [matchKey(person.name), ...words(person.name)].some((key) => isTypo(key, wanted)),
  ];
  for (const rule of rules) {
    const found = people.filter(rule);
    if (found.length > 0) return ids(found);
  }
  return [];
}

/** The one person a name means, or null when it fits nobody or several people. */
export function matchPerson(sourceName: string, people: readonly { id: string; name: string }[]): string | null {
  const found = findPersonMatches(sourceName, people);
  return found.length === 1 && found[0] ? found[0] : null;
}
