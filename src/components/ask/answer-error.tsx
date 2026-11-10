"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { canRetry, type TurnError } from "./ask-events";
import { TOUR_TARGET } from "./pulse-classes";

/**
 * A failed answer: what happened in plain words, that nothing was lost, and
 * the way back (AI-native research §4.20). Rate limits count down to the
 * moment asking again is allowed.
 */
export function AnswerError({ error, onRetry, highlight = false }: { error: TurnError; onRetry: () => void; highlight?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!error.retryAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [error.retryAt]);

  const wait = error.retryAt ? Math.max(0, Math.ceil((error.retryAt - now) / 1000)) : 0;
  const retryable = canRetry(error);

  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="text-base leading-relaxed">
        {error.message}
        {wait > 0 && <> Try again in {wait} s.</>}
      </p>
      {retryable && (
        <Button type="button" size="sm" onClick={onRetry} disabled={wait > 0} className={cn(highlight && TOUR_TARGET)} data-tour-target={highlight || undefined}>
          <RotateCcw aria-hidden />
          {wait > 0 ? `Try again in ${wait} s` : "Try again"}
        </Button>
      )}
    </div>
  );
}
