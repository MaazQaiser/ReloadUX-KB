"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { waitingStage } from "./ask-events";
import { ThinkingDots } from "./thinking-dots";

/**
 * While an answer is on its way: nothing for the first moments, then the
 * real step ("Searching 11 projects…") with Pulse's dots, and past ten
 * seconds every step so far with an estimate. Never a spinner or a skeleton.
 */
export function TurnStatus({
  status,
  steps,
  startedAt,
  fixedWaitMs,
}: {
  status?: string;
  steps: readonly string[];
  startedAt: number;
  /** Holds the wait at this length instead of running the clock (the chat states page). */
  fixedWaitMs?: number;
}) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    if (fixedWaitMs !== undefined) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [fixedWaitMs]);
  const stage = waitingStage(fixedWaitMs ?? now - startedAt);
  if (stage === "hidden") return null;

  return (
    <div className="flex flex-col gap-2 text-base text-foreground/80">
      <p className="flex items-center gap-2">
        {status ?? "Thinking"}…
        <ThinkingDots />
      </p>
      {stage === "long" && (
        <div className="flex flex-col gap-1.5 text-sm text-foreground/60">
          {steps.length > 1 && (
            <ol className="flex flex-col gap-1" aria-label="Steps so far">
              {steps.slice(0, -1).map((step, index) => (
                <li key={`${step}-${index}`} className="flex items-center gap-2">
                  <Check aria-hidden className="size-3.5" />
                  {step}
                </li>
              ))}
            </ol>
          )}
          <p>This is taking longer than usual; most answers take under 30 seconds. Press Esc or Stop to cancel.</p>
        </div>
      )}
    </div>
  );
}

/** Pulse's done line, popping in once at the top of a finished answer. */
export function DoneLine({ text }: { text: string }) {
  return (
    <p className="flex animate-in items-center gap-1.5 text-sm text-foreground/70 duration-300 ease-pulse zoom-in-95 fade-in-0 motion-reduce:animate-none">
      <Check aria-hidden className="size-3.5" />
      {text}
    </p>
  );
}
