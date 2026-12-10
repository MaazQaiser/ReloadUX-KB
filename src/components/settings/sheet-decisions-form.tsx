"use client";

import { useActionState, useEffect, useState } from "react";
import { saveSheetDecisionsAction, type RoleFormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { SyncPreview } from "@/schemas/sheet-sync";

interface Row {
  name: string;
  row?: number;
  candidates: { slug: string; name: string }[];
  saved: string;
}

function DecisionSelect({ row, projects, value, onChange }: { row: Row; projects: SyncPreview["projects"]; value: string; onChange: (value: string) => void }) {
  const suggested = new Set(row.candidates.map((candidate) => candidate.slug));
  const id = `decision-${row.name}`;
  return (
    <div className="grid gap-1 border-b py-2 sm:grid-cols-[1fr_minmax(0,18rem)] sm:items-center sm:gap-3">
      <label htmlFor={id} className="text-sm">
        {row.name}
        {row.row !== undefined && <span className="text-muted-foreground"> · row {row.row}</span>}
      </label>
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)} className="h-8">
        <option value="">Decide later</option>
        <option value="new">New project (draft)</option>
        <option value="skip">Skip this row</option>
        {row.candidates.length > 0 && (
          <optgroup label="Closest names">
            {row.candidates.map((candidate) => (
              <option key={candidate.slug} value={candidate.slug}>
                Same as {candidate.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Another project">
          {projects
            .filter((project) => !suggested.has(project.slug))
            .map((project) => (
              <option key={project.slug} value={project.slug}>
                Same as {project.name}
              </option>
            ))}
        </optgroup>
      </NativeSelect>
    </div>
  );
}

/**
 * Decisions for sheet rows whose names didn't match a project exactly. They're
 * saved, so every later sync remembers them; "Decide later" clears one.
 */
export function SheetDecisionsForm({ preview, onSaved }: { preview: SyncPreview; onSaved: () => void }) {
  const rows: Row[] = [
    ...preview.unsure.map((item) => ({ name: item.name, row: item.row, candidates: item.candidates, saved: "" })),
    ...preview.decided.map((item) => ({ name: item.name, candidates: [], saved: item.choice })),
  ];
  const [choices, setChoices] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((row) => [row.name, row.saved])));
  const [state, action, pending] = useActionState<RoleFormState, FormData>(saveSheetDecisionsAction, null);

  useEffect(() => {
    if (state?.ok) onSaved();
  }, [state, onSaved]);

  if (rows.length === 0) return null;
  const changed = rows.filter((row) => (choices[row.name] ?? "") !== row.saved);
  const payload = JSON.stringify(changed.map((row) => ({ name: row.name, choice: choices[row.name] ?? "" })));
  const open = preview.unsure.length;

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="decisions" value={payload} />
      <details open={open > 0}>
        <summary className="cursor-pointer text-sm font-medium">
          Names to match ({open} waiting{preview.decided.length > 0 ? `, ${preview.decided.length} decided` : ""})
        </summary>
        <p className="mt-1 text-xs text-muted-foreground">
          These sheet rows didn&apos;t match a project name exactly. Until you choose, the import leaves them alone.
        </p>
        <div className="mt-2 max-h-[28rem] overflow-y-auto border-t">
          {rows.map((row) => (
            <DecisionSelect
              key={row.name}
              row={row}
              projects={preview.projects}
              value={choices[row.name] ?? ""}
              onChange={(value) => setChoices((current) => ({ ...current, [row.name]: value }))}
            />
          ))}
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending || changed.length === 0}>
          {pending ? "Saving…" : changed.length > 0 ? `Save ${changed.length} decision${changed.length === 1 ? "" : "s"}` : "No changes"}
        </Button>
        {state && (
          <p role="status" className={state.ok ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
