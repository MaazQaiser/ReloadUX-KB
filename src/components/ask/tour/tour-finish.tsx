"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Check, RotateCcw } from "lucide-react";
import { UserAvatar } from "@/components/auth/user-avatar";
import { Button } from "@/components/ui/button";
import { ENTER, EYEBROW, SUGGESTION } from "../pulse-classes";
import type { TourScript } from "./script";

interface TourFinishProps {
  script: TourScript;
  /** Admins can open the page that shows every state the tour didn't reach. */
  canReviewStates: boolean;
  onAskOwn: () => void;
  onReplay: () => void;
  /**
   * Brings the card into view when it appears; the Ask screen scrolls to the thread's end, so its
   * buttons sit above the composer. Pass a stable function: it runs again whenever it changes.
   */
  onShown?: () => void;
  /** The chat states page shows the card in place, without moving focus or scrolling. */
  inPlace?: boolean;
}

/**
 * The end of a guided tour, at the end of the thread: what it showed, then
 * the way into a real conversation. Focus moves here, so keyboard and screen
 * reader users land on the next step rather than on a bar that has gone.
 */
export function TourFinish({ script, canReviewStates, onAskOwn, onReplay, onShown, inPlace = false }: TourFinishProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (inPlace) return;
    headingRef.current?.focus({ preventScroll: true });
    onShown?.();
  }, [inPlace, onShown]);

  return (
    <section aria-labelledby="tour-finish-title" className={`flex flex-col gap-5 rounded-3xl border bg-muted/40 p-6 sm:p-7 ${ENTER}`}>
      <div className="flex items-center gap-3">
        <span aria-hidden>
          <UserAvatar name={script.persona.name} className="size-10" />
        </span>
        <div className="flex flex-col gap-1">
          <p className={EYEBROW}>Tour finished</p>
          <h2 ref={headingRef} id="tour-finish-title" tabIndex={-1} className="font-heading text-2xl leading-tight italic outline-none">
            That was {script.title}
          </h2>
        </div>
      </div>
      <p className="text-base leading-relaxed text-foreground/70">
        {script.steps.length} questions, every kind of answer, all from our project records.
      </p>
      <ul aria-label="What you saw" className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {script.steps.map((step) => (
          <li key={step.id} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/50" />
            {step.saw}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button type="button" onClick={onAskOwn}>
          Ask your own question
        </Button>
        <Button type="button" variant="outline" onClick={onReplay}>
          <RotateCcw aria-hidden />
          Watch again
        </Button>
        {canReviewStates && (
          <Link href="/settings/chat-states" className={`${SUGGESTION} text-sm`}>
            See every state
          </Link>
        )}
      </div>
    </section>
  );
}
