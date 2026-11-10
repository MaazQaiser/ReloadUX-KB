import { escapeRegExp } from "@/lib/regex";
import { STOP_WORDS, type LibraryEntry } from "./match";

/**
 * Near misses on project names, for "Did you mean…?": the most common
 * reason a quick question finds nothing is a typo in a name.
 */

/** How many letters to change, add or drop to turn one word into the other. */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, (previous[j - 1] ?? 0) + cost);
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

export interface CloseName {
  entry: LibraryEntry;
  /** The words as the person typed them, to swap for the name. */
  typed: string;
}

const flatten = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Projects a word or two of the question nearly names: "Admitley" (one
 * letter off Admitly), "shift ready" (Shiftready, spaced). For "Did you
 * mean…?" when nothing matched. Short words never count, so they can't
 * match a name by chance. Closest first.
 */
export function closeProjectNames(question: string, library: readonly LibraryEntry[]): CloseName[] {
  const words = [...question.matchAll(/[A-Za-z][A-Za-z0-9]*/g)].map((match) => match[0]);
  const spans: string[] = [];
  for (let start = 0; start < words.length; start++) {
    for (let size = 1; size <= 3 && start + size <= words.length; size++) spans.push(words.slice(start, start + size).join(" "));
  }
  const best = new Map<string, CloseName & { distance: number }>();
  for (const entry of library) {
    const name = flatten(entry.project.name);
    if (name.length < 5) continue;
    const allowed = name.length <= 6 ? 1 : 2;
    for (const span of spans) {
      const typed = flatten(span);
      if (typed.length < 5 || STOP_WORDS.has(span.toLowerCase())) continue;
      const distance = editDistance(typed, name);
      const known = best.get(entry.project.slug);
      if (distance <= allowed && (!known || distance < known.distance)) best.set(entry.project.slug, { entry, typed: span, distance });
    }
  }
  return [...best.values()].sort((a, b) => a.distance - b.distance).map(({ entry, typed }) => ({ entry, typed }));
}

/** The question with the near-miss words swapped for the project's name, however they were spaced or punctuated. */
export function withName(question: string, typed: string, name: string): string {
  const pattern = new RegExp(typed.split(" ").map(escapeRegExp).join("[^A-Za-z0-9]+"), "i");
  return question.replace(pattern, name);
}

