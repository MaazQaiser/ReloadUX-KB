import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { EYEBROW } from "../pulse-classes";

/**
 * Shared pieces of the answer blocks. Blocks are chat-native, not report
 * styled: an eyebrow label, hairlines and tints, no outer card (Pulse warns
 * that mixing chat and report styles is what makes a screen look off).
 */

export function BlockSection({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={label} className={cn("flex flex-col gap-3", className)}>
      <h3 className={EYEBROW}>{label}</h3>
      {children}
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

/** Label-and-value rows, ruled by hairlines, for facts and people. */
export function Rows({ rows }: { rows: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className="flex flex-col divide-y border-y text-sm">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[minmax(7.5rem,10rem)_1fr] gap-4 py-2.5">
          <dt className="text-foreground/60">{row.label}</dt>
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
      <p className="text-sm text-foreground/60">{label}</p>
      <p className="text-[15px] leading-relaxed">{text}</p>
    </div>
  );
}
