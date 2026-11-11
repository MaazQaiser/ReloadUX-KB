import type { LibraryEntry } from "./match";

/**
 * What a colleague adds to a list of matches (docs/voice/answer-persona.md §6):
 * which one to open first, and whose design it was. Both read the records
 * only: "fullest record" counts what a record holds, not how good the work was.
 */

/** The parts of a record worth opening it for, as a sentence lists them. */
export function recordHas({ project }: LibraryEntry): string[] {
  return [
    (project.challenge || project.what_we_did || project.outcomes) && "the story",
    project.metrics.length > 0 && "results in numbers",
    project.testimonial && "a client quote",
    project.visuals.length > 0 && "screens",
  ].filter((part): part is string => Boolean(part));
}

export interface StartWith {
  name: string;
  has: string[];
  lead?: string;
}

/** The best-documented of several matches, in their order; none when fewer than two parts set it apart. */
export function startWith(entries: readonly LibraryEntry[]): StartWith | null {
  if (entries.length < 2) return null;
  let best: LibraryEntry | undefined;
  for (const entry of entries) if (!best || recordHas(entry).length > recordHas(best).length) best = entry;
  if (!best) return null;
  const has = recordHas(best);
  if (has.length < 2) return null;
  return { name: best.project.name, has, ...(best.lead && !best.leadLeft && { lead: best.lead }) };
}

export interface LeadOf {
  name: string;
  projects: string[];
}

/** The lead designers of the first few matches who are still here, each with the projects they led. */
export function leadsOf(entries: readonly LibraryEntry[], max = 3): LeadOf[] {
  const leads = new Map<string, string[]>();
  for (const entry of entries.slice(0, max)) {
    if (!entry.lead || entry.leadLeft) continue;
    leads.set(entry.lead, [...(leads.get(entry.lead) ?? []), entry.project.name]);
  }
  return [...leads].map(([name, projects]) => ({ name, projects }));
}
