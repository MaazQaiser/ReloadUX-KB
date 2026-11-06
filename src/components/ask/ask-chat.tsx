"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnswerTurn } from "./answer-turn";
import { announcement, latestSuggestions } from "./ask-events";
import { AskComposer } from "./ask-composer";
import { AskWelcome } from "./ask-welcome";
import { JumpToLatest } from "./jump-to-latest";
import { ProjectPanel } from "./project-panel";
import { useAsk } from "./use-ask";
import { useThreadScroll } from "./use-thread-scroll";
import { useOnline } from "./use-online";

/** Height the floating composer and its hint cover at the bottom of the view. */
const COMPOSER_INSET = 150;

/**
 * The Ask screen: one conversation on one page (Pulse). `name` is the
 * signed-in person's first name, for the welcome; `preview` marks answers
 * made without Claude, so nobody mistakes them for the agent.
 */
export function AskChat({ starters, name, preview }: { starters: readonly string[]; name?: string; preview: boolean }) {
  const { turns, ask, retry, stop, reset, busy } = useAsk();
  const [question, setQuestion] = useState("");
  const [openProject, setOpenProject] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const online = useOnline();
  const lastTurn = turns.at(-1);
  const { tailRef, endRef, atBottom, jump } = useThreadScroll(lastTurn && { key: lastTurn.key, settled: lastTurn.state !== "streaming" }, {
    composerInset: COMPOSER_INSET,
  });
  const { followUps, choices } = latestSuggestions(turns);

  // Hand focus back to the box when an answer ends, so the next question is one keystroke away.
  const lastState = lastTurn?.state;
  useEffect(() => {
    // preventScroll: focusing must not cancel the smooth scroll that brings the new answer into view.
    if (lastState && lastState !== "streaming") inputRef.current?.focus({ preventScroll: true });
  }, [lastState]);

  // Esc stops an answer on its way, unless it's closing the project panel.
  useEffect(() => {
    if (!busy) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && openProject === null) stop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, openProject, stop]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setQuestion("");
    void ask(trimmed);
  }

  function newChat() {
    reset();
    setQuestion("");
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    // Pulse's single 840px column.
    <div className="mx-auto flex w-full max-w-[52.5rem] flex-1 flex-col gap-8">
      {turns.length === 0 ? (
        <AskWelcome name={name} preview={preview} starters={starters} onAsk={send} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <h1 className="sr-only">Ask about projects</h1>
            <span />
            <Button type="button" variant="ghost" size="sm" onClick={newChat}>
              <Plus aria-hidden />
              New chat
            </Button>
          </div>
          <ol className="flex flex-col gap-8" aria-label="Conversation">
            {turns.map((turn) => (
              <AnswerTurn
                key={turn.key}
                turn={turn}
                onOpenProject={setOpenProject}
                onAsk={send}
                onRetry={(key) => void retry(key)}
                followUps={turn === lastTurn ? followUps : []}
                busy={busy}
              />
            ))}
          </ol>
          <div ref={tailRef} aria-hidden className="-mt-8 h-px" />
        </>
      )}

      <ProjectPanel slug={openProject} onClose={() => setOpenProject(null)} />

      {/* One polite announcement per change of state, never the streamed text itself (AI-native rule 19). */}
      <p role="status" className="sr-only">
        {announcement(lastTurn)}
      </p>
      {/* Room for the floating composer, with the end marker after it, so following the thread shows the whole last answer. */}
      <div aria-hidden className="h-52 shrink-0" />
      <div ref={endRef} aria-hidden className="-mt-8 h-px" />

      {turns.length > 0 && !atBottom && <JumpToLatest onJump={jump} />}
      <AskComposer
        ref={inputRef}
        value={question}
        onChange={setQuestion}
        onSend={send}
        onStop={stop}
        busy={busy}
        offline={!online}
        choices={choices}
      />
    </div>
  );
}
