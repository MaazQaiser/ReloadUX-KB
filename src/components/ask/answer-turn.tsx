"use client";

import { useState } from "react";
import { UxAvatar } from "@/components/ux-avatar";
import { AnswerActions } from "./answer-actions";
import { AnswerError } from "./answer-error";
import { doneLine, type Turn } from "./ask-events";
import { AnswerBlocks } from "./blocks/answer-blocks";
import { ProjectCards } from "./blocks/project-list-block";
import { FollowUps } from "./follow-ups";
import { ENTER, SUGGESTION } from "./pulse-classes";
import { RichText } from "./rich-text";
import { DoneLine, TurnStatus } from "./turn-status";
import { useRevealedText } from "./use-revealed-text";
import { turnElementId } from "./use-thread-scroll";
import { VerdictBadge } from "./verdict-badge";

interface AnswerTurnProps {
  turn: Turn;
  onOpenProject: (slug: string) => void;
  onAsk: (question: string) => void;
  onRetry: (key: string) => void;
  /** Only the latest finished answer offers follow-ups. */
  followUps?: readonly string[];
  busy: boolean;
  /** The chat states page holds a waiting example at a set length; the Ask screen runs the clock. */
  fixedWaitMs?: number;
  /** What the guided tour is about to press here: a follow-up's question, or "retry". */
  highlight?: string;
}

/**
 * One question and its answer. The answer reads top to bottom: the done
 * line, the verdict, the reply, the rich blocks, the records it used, then
 * what you can do with it and where to go next (SPEC answer rules 1 and 5).
 */
export function AnswerTurn({ turn, onOpenProject, onAsk, onRetry, followUps = [], busy, fixedWaitMs, highlight }: AnswerTurnProps) {
  const streaming = turn.state === "streaming";
  const waiting = streaming && !turn.text && turn.projects.length === 0 && turn.blocks.length === 0;
  // Only an answer arriving now is revealed word by word; one opened from a saved chat shows whole.
  const [arrivedLive] = useState(streaming);
  const { shown, revealing } = useRevealedText(turn.text, arrivedLive);
  // Cards, records and actions wait for the text, so the answer reads in order.
  const settled = !revealing;
  const done = turn.state === "done" && settled;
  // Agent answers carry cards without a list block; show them as the default grid.
  const looseCards = !turn.blocks.some((block) => block.kind === "project_list");

  return (
    // A question sits 16px above its answer; pairs are 32px apart (set on the list).
    // The scroll margin clears the sticky header: two rows on phones, one from sm up.
    // Focusable (not tabbable), so jumping here from the conversation outline moves focus to this exchange.
    <li id={turnElementId(turn.key)} tabIndex={-1} className="flex scroll-mt-36 flex-col gap-4 outline-none sm:scroll-mt-24">
      {/* The user's turn: a solid ink bubble whose sharp top-right corner is the speech tail. */}
      <p
        className={`max-w-[min(45rem,85%)] self-end rounded-2xl rounded-tr-md bg-primary px-5 py-3 text-base leading-relaxed whitespace-pre-line text-primary-foreground ${ENTER}`}
      >
        <span className="sr-only">You asked: </span>
        {turn.question}
      </p>

      {/* On phones the avatar column drops away, so the answer gets the full width, as native chat apps do. */}
      <section aria-label="Answer" className={`flex min-w-0 items-start gap-3 ${ENTER}`}>
        <UxAvatar className="hidden sm:block" />
        {/* The answer's parts (status, verdict and text, blocks, what to do next) sit 24px apart. */}
        <div className="flex min-w-0 flex-1 flex-col gap-6 sm:pt-1">
          {waiting && <TurnStatus status={turn.status} steps={turn.steps} startedAt={turn.startedAt} fixedWaitMs={fixedWaitMs} />}
          {done && <DoneLine text={doneLine(turn)} />}

          {(turn.verdict || turn.text) && (
            <div className="flex flex-col gap-3">
              {turn.verdict && <VerdictBadge verdict={turn.verdict} criteria={turn.criteria} />}
              {shown && <RichText text={shown} />}
            </div>
          )}

          {settled && turn.blocks.length > 0 && <AnswerBlocks blocks={turn.blocks} projects={turn.projects} onOpenProject={onOpenProject} />}
          {settled && looseCards && <ProjectCards projects={turn.projects} onOpen={onOpenProject} />}

          {turn.state === "stopped" && <p className="text-sm text-foreground/60">Stopped. Ask again whenever you&apos;re ready.</p>}
          {turn.state === "error" && turn.error && <AnswerError error={turn.error} onRetry={() => onRetry(turn.key)} highlight={highlight === "retry"} />}

          {done && (
            <div className="flex flex-col gap-4">
              {turn.records.length > 0 && (
                <p className="text-sm text-foreground/60">
                  Records used:{" "}
                  {turn.records.map((record, index) => (
                    <span key={record.slug}>
                      {index > 0 && ", "}
                      <button type="button" aria-haspopup="dialog" onClick={() => onOpenProject(record.slug)} className={SUGGESTION}>
                        {record.name}
                      </button>
                    </span>
                  ))}
                </p>
              )}
              {/* A question back ("which project?") has nothing to copy or rate; its choices sit in the composer. */}
              {!turn.blocks.some((block) => block.kind === "choices") && <AnswerActions turn={turn} onRetry={() => onRetry(turn.key)} onAsk={onAsk} busy={busy} />}
              <FollowUps questions={followUps} onAsk={onAsk} disabled={busy} highlight={highlight} />
            </div>
          )}
        </div>
      </section>
    </li>
  );
}
