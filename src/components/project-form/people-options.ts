import type { FormPerson } from "@/app/(app)/projects/actions";
import type { PersonRole } from "@/schemas/tags";

export interface PersonOption {
  value: string;
  label: string;
}

/** People who can fill a role: active ones, plus anyone already selected (who may have left since). */
export function optionsFor(people: readonly FormPerson[], role: PersonRole, selected: readonly string[]): PersonOption[] {
  return people
    .filter((person) => person.roles.includes(role) && (person.active || selected.includes(person.id)))
    .map((person) => ({ value: person.id, label: person.active ? person.name : `${person.name} (former)` }));
}
