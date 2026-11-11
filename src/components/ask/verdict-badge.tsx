import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ANSWER_VERDICT } from "@/lib/constants";
import type { AnswerCriterion, AnswerVerdict } from "@/schemas/answer";

const VARIANT = { yes: "default", partly: "secondary", no: "outline" } as const;

/**
 * The verdict first (SPEC answer rule 1). "Partly" lists which parts of the
 * question the records cover and which they don't, never a percentage
 * (AI-native research §7.1).
 */
export function VerdictBadge({ verdict, criteria = [] }: { verdict: AnswerVerdict; criteria?: readonly AnswerCriterion[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Badge variant={VARIANT[verdict]} className="h-6 px-3 text-sm">
        <span className="sr-only">Verdict: </span>
        <span>{ANSWER_VERDICT.labels[verdict]}</span>
      </Badge>
      {criteria.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/70" aria-label="What the records cover">
          {criteria.map((criterion) => (
            <li key={criterion.label} className="flex items-center gap-1">
              {criterion.met ? <Check aria-hidden className="size-3.5" /> : <X aria-hidden className="size-3.5 text-foreground/50" />}
              <span className={criterion.met ? "" : "text-foreground/50 line-through decoration-foreground/30"}>{criterion.label}</span>
              <span className="sr-only">{criterion.met ? ": covered" : ": not covered"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
