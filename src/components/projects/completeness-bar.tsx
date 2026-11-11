import type { Completeness } from "@/lib/completeness";

/** The record page's completeness meter in small, for project tiles and list rows: a square violet bar on a rule. */
export function CompletenessBar({ completeness }: { completeness: Completeness }) {
  return (
    <div className="flex items-center gap-2">
      <div
        role="meter"
        aria-label="Record completeness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={completeness.score}
        className="h-1 w-12 overflow-hidden bg-pulse-rule"
      >
        <div className="h-full bg-pulse-accent" style={{ width: `${completeness.score}%` }} />
      </div>
      <span className="text-[13px] text-pulse-tertiary tabular-nums">{completeness.score}%</span>
    </div>
  );
}
