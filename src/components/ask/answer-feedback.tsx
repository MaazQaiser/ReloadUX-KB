"use client";

import { useState, useTransition } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { submitAnswerFeedbackAction } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FEEDBACK_REASON, MAX_FEEDBACK_NOTE_LENGTH } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { FeedbackReason } from "@/schemas/answer";
import { CHIP, CHIP_SELECTED } from "./pulse-classes";

type Rating = "up" | "down";

/** Says where the feedback went (AI-native research §4.11): preview answers aren't reviewed. */
function thanks(rating: Rating, preview: boolean): string {
  if (rating === "up") return "Thanks for the feedback.";
  return preview ? "Thanks. Preview answers don't go to the review queue." : "Thanks, sent to the review queue.";
}

/**
 * Thumbs up in one tap; thumbs down asks what was wrong with a few reason
 * chips and an optional note, so the review queue can group gaps by cause.
 */
export function AnswerFeedback({ turnId, preview = false }: { turnId: string; preview?: boolean }) {
  const [rating, setRating] = useState<Rating | null>(null);
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<Rating | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const noteId = `feedback-note-${turnId}`;

  function send(chosen: Rating) {
    setError(null);
    startTransition(async () => {
      const result = await submitAnswerFeedbackAction({
        turn_id: turnId,
        rating: chosen,
        ...(chosen === "down" && { reason: reason ?? undefined, note: note.trim() || undefined }),
      });
      if (result.ok) setSent(chosen);
      else setError(result.message);
    });
  }

  function choose(chosen: Rating) {
    setRating(chosen);
    setSent(null);
    // A thumbs down asks what was wrong first; a thumbs up is sent straight away.
    if (chosen === "up") send("up");
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1" role="group" aria-label="Was this answer useful?">
        <span className="mr-1 text-sm text-foreground/60">Useful?</span>
        <Button
          type="button"
          variant={rating === "up" ? "secondary" : "ghost"}
          size="icon-sm"
          aria-pressed={rating === "up"}
          aria-label="Yes, useful"
          disabled={pending}
          onClick={() => choose("up")}
        >
          <ThumbsUp aria-hidden />
        </Button>
        <Button
          type="button"
          variant={rating === "down" ? "secondary" : "ghost"}
          size="icon-sm"
          aria-pressed={rating === "down"}
          aria-label="No, not useful"
          disabled={pending}
          onClick={() => choose("down")}
        >
          <ThumbsDown aria-hidden />
        </Button>
        {sent && (
          <span role="status" className="ml-1 text-sm text-foreground/60">
            {thanks(sent, preview)}
          </span>
        )}
      </div>

      {rating === "down" && !sent && (
        <form
          className="flex max-w-xl flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            send("down");
          }}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm text-foreground/80">What was wrong?</legend>
            <div className="flex flex-wrap gap-2">
              {FEEDBACK_REASON.keys.map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={reason === key}
                  onClick={() => setReason(reason === key ? null : key)}
                  className={cn(CHIP, reason === key && CHIP_SELECTED)}
                >
                  {FEEDBACK_REASON.labels[key]}
                </button>
              ))}
            </div>
          </fieldset>
          <Label htmlFor={noteId} className="text-sm font-normal text-foreground/80">
            Anything to add? (optional)
          </Label>
          <Textarea
            id={noteId}
            value={note}
            maxLength={MAX_FEEDBACK_NOTE_LENGTH}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Which project was missing, or what's out of date"
            rows={2}
          />
          <div>
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Sending…" : "Send feedback"}
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
