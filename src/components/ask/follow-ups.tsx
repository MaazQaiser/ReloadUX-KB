import { SUGGESTION } from "./pulse-classes";

/**
 * Pulse's post-answer suggestions: a few underlined questions under the
 * latest answer, gone once the next question is asked. Each one sends at once.
 */
export function FollowUps({ questions, onAsk, disabled }: { questions: readonly string[]; onAsk: (question: string) => void; disabled?: boolean }) {
  if (questions.length === 0) return null;
  return (
    <ul className="flex flex-col items-start gap-2" aria-label="Suggested follow-ups">
      {questions.map((question) => (
        <li key={question}>
          <button type="button" className={SUGGESTION} onClick={() => onAsk(question)} disabled={disabled}>
            {question}
          </button>
        </li>
      ))}
    </ul>
  );
}
