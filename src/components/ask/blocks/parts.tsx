import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { RECORD_HEADING } from "@/components/record-type";
import { TYPE } from "../pulse-classes";

/**
 * Shared pieces of the answer blocks. A block shows part of a project's
 * record, so it speaks the record's language, as the project page, the
 * drawers and the cards do: a violet serif heading over ruled rows, no outer
 * card. The conversation around it (bubbles, ask box, chips) stays chat-native.
 */

/** A section of the record: its heading 16px above the content, the parts inside 24px apart. */
export function BlockSection({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={label} className={cn("flex flex-col gap-4", className)}>
      <h3 className={RECORD_HEADING}>{label}</h3>
      <div className="flex flex-col gap-6">{children}</div>
    </section>
  );
}

export function ChipList({ values, label }: { values: readonly string[]; label?: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {values.map((value) => (
        <li key={value}>
          <Badge variant="outline">{value}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** Label-and-value rows, ruled like the project page's, for facts and people. */
export function Rows({ rows }: { rows: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className={cn(TYPE.small, "flex flex-col divide-y divide-pulse-rule border-y border-pulse-rule")}>
      {rows.map((row) => (
        // On phones the label column stays at its minimum, so tags and names get the width.
        <div key={row.label} className="grid grid-cols-[7rem_1fr] gap-3 py-2.5 sm:grid-cols-[minmax(7rem,9rem)_1fr] sm:gap-4">
          <dt className="text-foreground/70">{row.label}</dt>
          <dd className="min-w-0 break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A short piece of story with its label: challenge, what we did, outcomes. */
export function StoryText({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <div className="flex flex-col gap-1">
      <p className={cn(TYPE.small, "font-medium text-foreground/70")}>{label}</p>
      <p className={cn(TYPE.body, "text-foreground/90")}>{text}</p>
    </div>
  );
}
