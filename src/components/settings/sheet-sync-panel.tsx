"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { previewSheetSyncAction, type PreviewState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import type { SheetImportRun, SyncSummary } from "@/schemas/sheet-sync";
import { SheetDecisionsForm } from "./sheet-decisions-form";
import { useSheetImport } from "./use-sheet-import";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function summaryLine(summary: SyncSummary, preview: boolean): string {
  const parts = [
    `${plural(summary.updated, "project")} ${preview ? "would get" : "got"} new details`,
    `${plural(summary.created, "new draft")}${preview ? " would be made" : ""}`,
    `${summary.unchanged} unchanged`,
  ];
  if (summary.needsDecision > 0) parts.push(`${summary.needsDecision} waiting for a decision`);
  if (summary.failed.length > 0) parts.push(`${summary.failed.length} failed`);
  return parts.join(" · ");
}

function timeOf(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function LastRun({ run }: { run: SheetImportRun | null }) {
  if (!run) return <p className="text-sm text-muted-foreground">Not imported yet.</p>;
  if (run.status === "running") return <p className="text-sm">An import started {timeOf(run.started_at)} is still running.</p>;
  if (run.status === "failed") {
    return (
      <p className="text-sm text-destructive">
        Last import failed {timeOf(run.finished_at ?? run.started_at)}: {run.error ?? "unknown error"}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground">
      Last synced {timeOf(run.finished_at ?? run.started_at)}
      {run.summary ? `: ${summaryLine(run.summary, false)}` : ""}
      {run.summary && run.summary.needsDecision > 0 ? ". Preview to choose for the rows waiting." : ""}
    </p>
  );
}

function Failures({ summary }: { summary: SyncSummary }) {
  if (summary.failed.length === 0) return null;
  return (
    <ul className="list-disc pl-5 text-xs text-destructive">
      {summary.failed.map((failure) => (
        <li key={failure.name}>
          {failure.name}: {failure.reason}
        </li>
      ))}
    </ul>
  );
}

/**
 * Preview, then Import (Sync now once something has been imported). Preview
 * writes nothing; the import fills gaps in existing projects and saves new
 * ones as drafts for review, so nothing reaches Ask unchecked.
 */
export function SheetSyncPanel({ lastRun }: { lastRun: SheetImportRun | null }) {
  const router = useRouter();
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewing, startPreview] = useTransition();

  const runPreview = useCallback(() => {
    startPreview(async () => {
      setPreview(await previewSheetSyncAction());
      setPreviewKey((key) => key + 1);
    });
  }, []);
  const refresh = useCallback(() => router.refresh(), [router]);
  const { state, start, follow } = useSheetImport(refresh);

  // Opened (or refreshed) while an import runs: show its bar rather than a disabled button.
  const runningOnLoad = lastRun?.status === "running";
  useEffect(() => {
    if (runningOnLoad) void follow();
  }, [runningOnLoad, follow]);

  // Rows still waiting after an import can only be imported once someone decides, so open the choices straight away.
  const waitingAfterImport = state.phase === "done" ? state.summary.needsDecision : 0;
  useEffect(() => {
    if (waitingAfterImport > 0) runPreview();
  }, [waitingAfterImport, runPreview]);

  const running = state.phase === "running" || lastRun?.status === "running";
  const imported = lastRun?.status === "succeeded";

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <div className="flex flex-col gap-1">
        <p className="font-medium">Import from the sheet</p>
        <LastRun run={lastRun} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={runPreview} disabled={previewing || running}>
          {previewing ? "Reading the sheet…" : "Preview"}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setPreview(null);
            void start();
          }}
          disabled={running || previewing}
        >
          {state.phase === "running" ? "Importing…" : imported ? "Sync now" : "Import"}
        </Button>
      </div>

      {state.phase === "running" && (
        <div role="status" className="flex flex-col gap-1">
          <p className="text-sm">
            {state.total > 0 ? `${state.done} of ${state.total}: ${state.label}` : state.label}
          </p>
          {state.total > 0 && <progress value={state.done} max={state.total} className="h-1.5 w-full" aria-label="Import progress" />}
        </div>
      )}
      {state.phase === "done" && (
        <div role="status" className="flex flex-col gap-1">
          <p className="text-sm">Done: {summaryLine(state.summary, false)}.</p>
          {state.summary.created > 0 && <p className="text-xs text-muted-foreground">New projects are drafts: approve them under Projects → Drafts to show them in Ask.</p>}
          {state.summary.needsDecision > 0 && (
            <p className="text-xs">
              {plural(state.summary.needsDecision, "row")} didn&apos;t match a project and {state.summary.needsDecision === 1 ? "was" : "were"} left out: choose
              for each below, save, then Sync again.
            </p>
          )}
          <Failures summary={state.summary} />
        </div>
      )}
      {state.phase === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}

      {preview && !preview.ok && (
        <p role="alert" className="text-sm text-destructive">
          {preview.message}
        </p>
      )}
      {preview?.ok && (
        <div className="flex flex-col gap-3">
          <p role="status" className="text-sm">
            Preview of “{preview.preview.title ?? "the sheet"}”: {summaryLine(preview.preview.summary, true)}. Nothing has been saved.
          </p>
          {preview.preview.wouldUpdate.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm">Projects that would get new details ({preview.preview.wouldUpdate.length})</summary>
              <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                {preview.preview.wouldUpdate.map((item) => (
                  <li key={`${item.slug}-${item.name}`}>
                    {item.name}: {item.fields.join(", ")}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {preview.preview.wouldCreate.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm">New drafts ({preview.preview.wouldCreate.length})</summary>
              <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                {preview.preview.wouldCreate.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </details>
          )}
          <Failures summary={preview.preview.summary} />
          <SheetDecisionsForm key={previewKey} preview={preview.preview} onSaved={runPreview} />
        </div>
      )}
    </div>
  );
}
