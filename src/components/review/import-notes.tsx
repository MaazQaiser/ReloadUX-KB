import { TAG_LIST_TITLES, type TagListName } from "@/lib/constants";
import type { DraftImportInfo } from "@/server/services/review";

function fieldTitle(field: string): string {
  return field in TAG_LIST_TITLES ? TAG_LIST_TITLES[field as TagListName] : field;
}

/** What the Notion import couldn't settle on its own, so the reviewer knows what to check. */
export function ImportNotes({ info }: { info: DraftImportInfo }) {
  const notes = info.notes;
  const unmatched = Object.entries(
    Object.groupBy(notes?.unmatched ?? [], (entry) => entry.field),
  ).map(([field, entries]) => [field, (entries ?? []).map((entry) => entry.value)] as const);
  const toCheck = [...(notes?.warnings ?? []), ...(notes?.conflicts ?? [])];

  return (
    <div className="flex max-w-2xl flex-col gap-2 text-sm">
      <a href={info.notion_url} target="_blank" rel="noopener noreferrer" className="w-fit text-soft-foreground underline underline-offset-4 hover:text-foreground">
        From Notion<span className="sr-only"> (opens in a new tab)</span>
      </a>
      {toCheck.length > 0 && (
        <ul className="list-disc pl-5 text-soft-foreground">
          {toCheck.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      {unmatched.length > 0 && (
        <details className="text-soft-foreground">
          <summary className="w-fit cursor-pointer hover:text-foreground">
            Notion values with no matching tag ({notes?.unmatched.length ?? 0})
          </summary>
          <dl className="mt-2 grid gap-1 pl-4 sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {unmatched.map(([field, values]) => (
              <div key={field} className="contents">
                <dt className="text-muted-foreground">{fieldTitle(field)}</dt>
                <dd>{values.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
