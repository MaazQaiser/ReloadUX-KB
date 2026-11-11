"use client";

import type { FormPerson } from "@/app/(app)/projects/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { TEAM_ROLE } from "@/lib/constants";
import type { TeamRow } from "@/schemas/project-form";
import { FieldError, useFieldId } from "./fields";
import { optionsFor } from "./people-options";

const BLANK_ROW: TeamRow = { role: "", person: "" };

/**
 * The rest of the team by role: delivery lead, developers, QA and so on
 * (SPEC.md decisions log, 2026-11-06). Pick the role first, then the person;
 * each person list holds only people who have that role.
 */
export function TeamFields({
  rows,
  onChange,
  people,
  errors,
}: {
  rows: TeamRow[];
  onChange: (rows: TeamRow[]) => void;
  people: readonly FormPerson[];
  errors: Record<string, string>;
}) {
  const idFor = useFieldId();
  const selected = rows.map((row) => row.person).filter(Boolean);

  function update(index: number, next: Partial<TeamRow>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...next } : row)));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium">Team</legend>
      <p className="-mt-1 mb-1 text-xs text-muted-foreground">
        Everyone else who worked on it, such as the delivery lead, developers and QA.
      </p>
      {rows.map((row, index) => {
        const rolePath = `team.${index}.role`;
        const personPath = `team.${index}.person`;
        const options = row.role ? optionsFor(people, row.role, selected) : [];
        return (
          <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="flex flex-1 flex-col gap-1">
              <Label htmlFor={idFor(rolePath)} className="sr-only">
                {`Team member ${index + 1} role`}
              </Label>
              <NativeSelect
                id={idFor(rolePath)}
                value={row.role}
                // A new role usually means a different person, so the person is cleared.
                onChange={(event) => update(index, { role: event.target.value as TeamRow["role"], person: "" })}
                aria-invalid={errors[rolePath] ? true : undefined}
                aria-describedby={errors[rolePath] ? `${idFor(rolePath)}-error` : undefined}
                className="w-full"
              >
                <NativeSelectOption value="">Choose a role…</NativeSelectOption>
                {TEAM_ROLE.keys.map((key) => (
                  <NativeSelectOption key={key} value={key}>
                    {TEAM_ROLE.labels[key]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldError path={rolePath} error={errors[rolePath]} />
            </div>
            <div className="flex flex-1 flex-col gap-1">
              <Label htmlFor={idFor(personPath)} className="sr-only">
                {`Team member ${index + 1} person`}
              </Label>
              <NativeSelect
                id={idFor(personPath)}
                value={row.person}
                onChange={(event) => update(index, { person: event.target.value })}
                disabled={!row.role}
                aria-invalid={errors[personPath] ? true : undefined}
                aria-describedby={errors[personPath] ? `${idFor(personPath)}-error` : undefined}
                className="w-full"
              >
                <NativeSelectOption value="">
                  {!row.role ? "Pick a role first" : options.length === 0 ? "No one with this role yet" : "Choose a person…"}
                </NativeSelectOption>
                {options.map((option) => (
                  <NativeSelectOption key={option.value} value={option.value}>
                    {option.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldError path={personPath} error={errors[personPath]} />
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              aria-label={`Remove team member ${index + 1}`}
            >
              Remove
            </Button>
          </div>
        );
      })}
      <FieldError path="team" error={errors.team} />
      <div>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, BLANK_ROW])}>
          Add team member
        </Button>
      </div>
    </fieldset>
  );
}
