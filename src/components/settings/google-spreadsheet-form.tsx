"use client";

import { useActionState, useRef } from "react";
import { clearGoogleSpreadsheetAction, saveGoogleSpreadsheetAction, type RoleFormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SavedSheet {
  id: string;
  title: string;
}

function StatusLine({ state }: { state: RoleFormState }) {
  if (!state) return null;
  return (
    <p role="status" className={state.ok ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
      {state.message}
    </p>
  );
}

/**
 * The portfolio sheet the import reads with this account. Saving checks the
 * account can open it, so the field only ever holds a sheet that works.
 */
export function GoogleSpreadsheetForm({ connectionId, saved }: { connectionId: string; saved?: SavedSheet }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [saveState, saveAction, saving] = useActionState<RoleFormState, FormData>(async (previous, formData) => {
    const result = await saveGoogleSpreadsheetAction(previous, formData);
    if (result?.ok) formRef.current?.reset();
    return result;
  }, null);
  const [clearState, clearAction, clearing] = useActionState<RoleFormState, FormData>(clearGoogleSpreadsheetAction, null);
  const inputId = `google-sheet-${connectionId}`;

  return (
    <div className="flex flex-col gap-2 border-t pt-3">
      <p className="text-sm font-medium">Portfolio sheet</p>
      {saved ? (
        <form action={clearAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="connectionId" value={connectionId} />
          <a
            href={`https://docs.google.com/spreadsheets/d/${saved.id}/edit`}
            target="_blank"
            rel="noreferrer"
            className="text-sm underline underline-offset-4 break-all"
          >
            {saved.title}
          </a>
          <Button type="submit" size="sm" variant="ghost" disabled={clearing}>
            {clearing ? "Removing…" : "Remove"}
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">No sheet saved. The import reads the one you save here.</p>
      )}
      <StatusLine state={clearState} />

      <form ref={formRef} action={saveAction} className="flex flex-col gap-1">
        <input type="hidden" name="connectionId" value={connectionId} />
        <Label htmlFor={inputId} className="text-xs text-muted-foreground">
          {saved ? "Use a different sheet: link or id" : "Sheet link or id"}
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id={inputId}
            name="spreadsheet"
            required
            maxLength={2000}
            autoComplete="off"
            placeholder="https://docs.google.com/spreadsheets/d/…"
            className="h-8"
          />
          <Button type="submit" size="sm" variant="outline" disabled={saving}>
            {saving ? "Checking…" : "Save"}
          </Button>
        </div>
        <StatusLine state={saveState} />
      </form>
    </div>
  );
}
