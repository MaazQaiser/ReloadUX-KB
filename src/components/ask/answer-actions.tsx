"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { answerAsText } from "@/lib/answer-text";
import { AnswerFeedback } from "./answer-feedback";
import type { Turn } from "./ask-events";
import { useCopy } from "./use-copy";

/**
 * What can be done with a finished answer: copy it (with links, for sales),
 * ask it again, and say whether it helped (AI-native research §4.10, §4.11).
 */
export function AnswerActions({ turn, onRetry }: { turn: Turn; onRetry: () => void }) {
  const { state, copy } = useCopy();
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="sm" onClick={() => void copy(answerAsText(turn))}>
          {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
          {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : "Copy"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          <RotateCcw aria-hidden />
          Ask again
        </Button>
        <span role="status" className="sr-only">
          {state === "copied" ? "Answer copied." : state === "failed" ? "Couldn't copy the answer." : ""}
        </span>
      </div>
      {turn.turnId && <AnswerFeedback turnId={turn.turnId} preview={turn.preview} />}
    </div>
  );
}
