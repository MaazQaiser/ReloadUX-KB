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

const MIN_PERSON_SIMILARITY = 0.75;

/**
 * The person a sheet name means. The sheet mostly gives first names ("Talha",
 * "Shahamir") where the library has full ones ("Muhammad Talha", "Shahmir"),
 * so a name matches the whole name, one of its words, or a near spelling, and
 * only when exactly one person fits. Unmatched names are reported, not created.
 */
export function matchPerson(sheetName: string, people: readonly { id: string; name: string }[]): string | null {
  const wanted = matchKey(sheetName);
  if (!wanted) return null;
  const words = (name: string) =>
    name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const pick = (found: readonly { id: string }[]) => (found.length === 1 && found[0] ? found[0].id : null);

  const exact = pick(people.filter((person) => matchKey(person.name) === wanted));
  if (exact) return exact;
  const byWord = pick(people.filter((person) => words(person.name).includes(wanted)));
  if (byWord) return byWord;
  const near = people.filter((person) => [matchKey(person.name), ...words(person.name)].some((key) => similarity(key, wanted) >= MIN_PERSON_SIMILARITY));
  return pick(near);
}
