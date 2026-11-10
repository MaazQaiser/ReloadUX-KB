import { cn } from "@/lib/utils";
import { SUGGESTION, TOUR_TARGET } from "./pulse-classes";

/**
 * Pulse's post-answer suggestions: a few underlined questions under the
 * latest answer, gone once the next question is asked. Each one sends at once.
 * `highlight` rings the one the guided tour is about to press.
 */
export function FollowUps({
  questions,
  onAsk,
  disabled,
  highlight,
}: {
  questions: readonly string[];
  onAsk: (question: string) => void;
  disabled?: boolean;
  highlight?: string;
}) {
  if (questions.length === 0) return null;
  return (
    <ul className="flex flex-col items-start gap-2" aria-label="Suggested follow-ups">
      {questions.map((question) => (
        <li key={question}>
          <button
            type="button"
            className={cn(SUGGESTION, question === highlight && [TOUR_TARGET, "text-foreground"])}
            data-tour-target={question === highlight || undefined}
            onClick={() => onAsk(question)}
            disabled={disabled}
          >
            {question}
          </button>
        </li>
      ))}
    </ul>
  );
}
