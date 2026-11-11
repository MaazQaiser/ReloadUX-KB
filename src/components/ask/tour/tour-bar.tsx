"use client";

import { useEffect, useState } from "react";
import { Pause, Play, SkipForward, X } from "lucide-react";
import { UserAvatar } from "@/components/auth/user-avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ENTER } from "../pulse-classes";
import { currentStep, holdMessage, INTRO_MS, RECOVER_MS, resumeAsksAgain, tourAnnouncement, type TourState } from "./tour-machine";

interface TourBarProps {
  tour: TourState;
  /** How long the current answer is given before the next question. */
  readMs: number;
  canSkip: boolean;
  onPause: () => void;
  onResume: () => void;
  onNext: () => void;
  onExit: () => void;
  /** Off on the chat states page, where many bars sit side by side and none of them is live. */
  announce?: boolean;
}

/** Seconds until a rate limit lifts, ticking down once a second. */
function useSecondsUntil(at: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [at]);
  return at ? Math.max(0, Math.ceil((at - now) / 1000)) : 0;
}

/** How long the current step's progress fills for, when it is waiting on a timer. */
function fillMs(tour: TourState, readMs: number): number | undefined {
  if (tour.hold) return undefined;
  if (tour.phase === "intro") return INTRO_MS;
  if (tour.phase === "reading") return readMs;
  if (tour.phase === "recovering") return RECOVER_MS;
  return undefined;
}

/**
 * The guided tour's controls, docked above the composer: who is asking, which
 * step this is and what it shows, and Pause, Next and Exit. It never covers
 * the thread, and every wait can be paused (WCAG 2.2.2).
 */
export function TourBar({ tour, readMs, canSkip, onPause, onResume, onNext, onExit, announce = true }: TourBarProps) {
  const { script, hold, phase } = tour;
  const step = currentStep(tour);
  const total = script.steps.length;
  const seconds = useSecondsUntil(hold?.reason === "blocked" ? hold.retryAt : undefined);
  const fill = fillMs(tour, readMs);

  const line = hold
    ? `${holdMessage(hold)}${seconds > 0 ? ` Carrying on in ${seconds} s.` : ""}`
    : phase === "intro"
      ? script.intro
      : (step?.caption ?? "");
  const position = phase === "intro" ? "Starting" : `Step ${Math.min(tour.step + 1, total)} of ${total}`;
  const skipLabel = resumeAsksAgain(hold) ? "Skip this step" : "Next step";

  return (
    <section aria-label={`${script.title} controls`} className={cn("pointer-events-auto w-full max-w-[44.1rem] rounded-2xl border bg-background/80 p-3 shadow-pulse-soft backdrop-blur-xl sm:px-4", ENTER)}>
      <div className="flex items-start gap-3">
        {/* On phones the words need the room more than the face does. */}
        <span aria-hidden className="hidden shrink-0 pt-0.5 sm:block">
          <UserAvatar name={script.persona.name} className="size-8" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-sm whitespace-nowrap">
            <span className="font-medium">{script.title}</span>
            <span className="text-foreground/60"> · {position}</span>
          </p>
          <p className="line-clamp-2 text-sm leading-snug text-foreground/70">{line}</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {hold ? (
            <Button type="button" variant="ghost" size="icon-sm" onClick={onResume} aria-label="Resume tour" title="Resume tour">
              <Play aria-hidden />
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="icon-sm" onClick={onPause} aria-label="Pause tour" title="Pause tour">
              <Pause aria-hidden />
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon-sm" onClick={onNext} disabled={!canSkip} aria-label={skipLabel} title={skipLabel}>
            <SkipForward aria-hidden />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onExit} aria-label="Exit tour" title="Exit tour">
            <X aria-hidden />
          </Button>
        </div>
      </div>

      {/* One segment a step: done ones in ink, the current one filling while it waits to move on. */}
      <ol aria-hidden className="mt-3 flex gap-1">
        {script.steps.map((candidate, index) => {
          const done = index < tour.step || phase === "finished";
          const current = index === tour.step && phase !== "intro";
          return (
            <li key={candidate.id} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
              {done && <span className="block size-full bg-foreground/70" />}
              {current && !done && (
                <span
                  // A new key restarts the fill when a wait begins again after a pause.
                  key={`${phase}-${fill ?? "still"}`}
                  className={cn("block size-full origin-left bg-foreground/40 motion-reduce:animate-none", fill ? "animate-tour-fill" : "scale-x-[0.15]")}
                  style={fill ? { animationDuration: `${fill}ms` } : undefined}
                />
              )}
            </li>
          );
        })}
      </ol>

      {announce && (
        <p role="status" className="sr-only">
          {tourAnnouncement(tour)}
        </p>
      )}
    </section>
  );
}
