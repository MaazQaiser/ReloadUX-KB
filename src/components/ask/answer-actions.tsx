"use client";

import { useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { answerAsText, ndaProjectsIn } from "@/lib/answer-text";
import { listPhrase } from "@/lib/list-phrase";
import { AnswerFeedback } from "./answer-feedback";
import type { Turn } from "./ask-events";
import { SUGGESTION } from "./pulse-classes";
import { useCopy } from "./use-copy";

/** More than two client-safe offers would bury the warning. */
const MAX_SAFE_OFFERS = 2;

/**
 * What can be done with a finished answer: copy it (with links, for sales),
 * ask it again, and say whether it helped (AI-native research §4.10, §4.11).
 * Copying an answer with an NDA project in it warns at that moment, with the
 * client-safe text one click away, because the small NDA pill is easy to miss.
 */
export function AnswerActions({ turn, onRetry, onAsk, busy = false }: { turn: Turn; onRetry: () => void; onAsk: (question: string) => void; busy?: boolean }) {
  const { state, copy } = useCopy();
  const nda = ndaProjectsIn(turn);
  const [warned, setWarned] = useState(false);

  async function copyAnswer() {
    // Only after it really copied: "Copied. … under NDA" on a failed copy would be untrue.
    if ((await copy(answerAsText(turn))) && nda.length > 0) setWarned(true);
  }

  const warning = `${listPhrase(nda)} ${nda.length === 1 ? "is" : "are"} under NDA, so keep this inside the team.`;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => void copyAnswer()}>
            {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : "Copy"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
            <RotateCcw aria-hidden />
            Ask again
          </Button>
          <span role="status" className="sr-only">
            {state === "copied" ? `Answer copied.${nda.length > 0 ? ` ${warning}` : ""}` : state === "failed" ? "Couldn't copy the answer." : ""}
          </span>
        </div>
        {turn.turnId && <AnswerFeedback turnId={turn.turnId} preview={turn.preview} />}
      </div>
      {warned && nda.length > 0 && (
        <div className="flex flex-col items-start gap-1.5 rounded-2xl bg-muted px-4 py-3 text-sm">
          <p className="text-foreground/80">Copied. {warning}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {nda.slice(0, MAX_SAFE_OFFERS).map((name) => (
              <li key={name}>
                <button type="button" className={`${SUGGESTION} text-sm`} onClick={() => onAsk(`Give me client-safe text for ${name}`)} disabled={busy}>
                  Get client-safe text for {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
