import { Check, X } from "lucide-react";
import Link from "next/link";
import type { BlockOf } from "@/schemas/answer-blocks";
import { listPhrase } from "@/lib/list-phrase";

/**
 * The honest parts of an answer: the nearest record on a No, what was
 * searched, and what a record doesn't hold (AI-native research rule 3).
 */

/** Pulse's scope callout: what the closest match covers, and what it doesn't. */
export function ClosestMatchBlock({ block }: { block: BlockOf<"closest_match"> }) {
  return (
    <section aria-label={`How ${block.name} compares`} className="flex flex-col gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
      {block.covers.length > 0 && (
        <p className="flex items-start gap-2">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
          <span>
            <span className="text-foreground/60">Covers: </span>
            {listPhrase(block.covers)}
          </span>
        </p>
      )}
      <p className="flex items-start gap-2">
        <X aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
        <span>
          <span className="text-foreground/60">Doesn&apos;t cover: </span>
          {listPhrase(block.missing)}
        </span>
      </p>
    </section>
  );
}

/** "What I searched": the terms and how many records, so a No can be judged. */
export function SearchScopeBlock({ block }: { block: BlockOf<"search_scope"> }) {
  return (
    <p className="text-xs text-pulse-tertiary">
      Searched {block.checked} {block.checked === 1 ? "project" : "projects"}
      {block.terms.length > 0 && <> for {block.terms.map((term) => `“${term}”`).join(" · ")}</>}
    </p>
  );
}

/** Fields the record doesn't have, said plainly (SPEC rule 2); logged gaps point to the review queue. */
export function NotRecordedBlock({ block }: { block: BlockOf<"not_recorded"> }) {
  return (
    <p className="text-sm text-foreground/60">
      Not recorded for {block.name}: {listPhrase(block.fields)}.
      {block.logged && (
        <>
          {" "}
          <Link href="/projects/review" className="underline decoration-border underline-offset-4 hover:text-foreground">
            Logged for review
          </Link>
          .
        </>
      )}
    </p>
  );
}
