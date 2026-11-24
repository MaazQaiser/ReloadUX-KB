import "server-only";
import { PERSON_NAME_ALIASES } from "@/lib/constants";
import type { Actor } from "@/schemas/common";
import type { Person } from "@/schemas/person";
import type { PersonRole } from "@/schemas/tags";
import { findPersonMatches } from "@/server/sheets/matching";
import { findOrCreatePersonByName } from "@/server/services/people";

/** Who the demo seed writes as (scripts/seed/run.ts); its people are made up. */
const SEED_ACTOR = "system:seed";

export type NameOutcome = { kind: "matched"; id: string } | { kind: "created"; id: string } | { kind: "would_create" } | { kind: "ambiguous"; ids: string[] };

/** "ABDULLAH ASIM", "hira qaiser" → "Abdullah Asim", "Hira Qaiser"; known aliases ("Ayan") → the full name. */
export function cleanPersonName(raw: string): string {
  const name = raw
    .replace(/[,;.]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const alias = PERSON_NAME_ALIASES[name.toLowerCase()];
  if (alias) return alias;
  // "ABDULLAH ASIM" and "hira qaiser" read as names; "McKay" keeps its capitals.
  const words = name === name.toUpperCase() ? name.toLowerCase().split(" ") : name.split(" ");
  return words.map((word) => (word === word.toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word)).join(" ");
}

/**
 * Turns names from an import into people, creating the ones nobody has yet.
 * Full names are settled before first names, so "Saliha" finds the "Saliha
 * Shahzad" another row brought in. A name that fits several people
 * ("Amna": Amna Hassan or Amna Jalil) is left for a person to pick.
 */
export class ImportPeople {
  private readonly people: { id: string; name: string }[];
  private readonly outcomes = new Map<string, NameOutcome>();

  constructor(
    library: readonly Person[],
    private readonly options: { actor: Actor; dryRun: boolean },
  ) {
    this.people = library.filter((person) => person.active && person.updated_by !== SEED_ACTOR).map(({ id, name }) => ({ id, name }));
  }

  /** Settles every name up front, longest first; returns what happened to each. */
  async settle(rawNames: Iterable<string>, role: PersonRole): Promise<Map<string, NameOutcome>> {
    const names = [...new Set([...rawNames].map(cleanPersonName).filter((name) => name.length > 1))];
    names.sort((a, b) => b.split(" ").length - a.split(" ").length || a.localeCompare(b));
    for (const name of names) {
      if (this.outcomes.has(name)) continue;
      const found = findPersonMatches(name, this.people);
      if (found.length === 1 && found[0]) this.outcomes.set(name, { kind: "matched", id: found[0] });
      else if (found.length > 1) this.outcomes.set(name, { kind: "ambiguous", ids: found });
      else if (this.options.dryRun) {
        this.outcomes.set(name, { kind: "would_create" });
        // Stand in for the person so later first names match them in a dry run too.
        this.people.push({ id: `dry-run:${name}`, name });
      } else {
        const created = await findOrCreatePersonByName(name, this.options.actor, { role });
        if (!created.ok) continue;
        this.people.push({ id: created.value.id, name: created.value.name });
        this.outcomes.set(name, { kind: "created", id: created.value.id });
      }
    }
    return this.outcomes;
  }

  /**
   * The person ids a list of names settled to, in order, each once. In a dry
   * run, people not created yet appear as "dry-run:<name>" stand-ins, so the
   * report shows them; a dry run never saves.
   */
  idsFor(rawNames: readonly string[]): string[] {
    const ids: string[] = [];
    for (const raw of rawNames) {
      const name = cleanPersonName(raw);
      const outcome = this.outcomes.get(name);
      let id: string | null = null;
      if (outcome?.kind === "matched" || outcome?.kind === "created") id = outcome.id;
      else if (outcome?.kind === "would_create") id = `dry-run:${name}`;
      if (id && !ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  /** A display name for an id this run knows, stand-ins included. */
  nameOf(id: string): string {
    return this.people.find((person) => person.id === id)?.name ?? id;
  }

  /** Names a person must look at, and names that were (or would be) added. */
  summary(): { created: string[]; wouldCreate: string[]; ambiguous: { name: string; candidates: string[] }[] } {
    const byId = new Map(this.people.map((person) => [person.id, person.name]));
    const entries = [...this.outcomes];
    return {
      created: entries.filter(([, outcome]) => outcome.kind === "created").map(([name]) => name),
      wouldCreate: entries.filter(([, outcome]) => outcome.kind === "would_create").map(([name]) => name),
      ambiguous: entries.flatMap(([name, outcome]) =>
        outcome.kind === "ambiguous" ? [{ name, candidates: outcome.ids.map((id) => byId.get(id) ?? id) }] : [],
      ),
    };
  }
}
