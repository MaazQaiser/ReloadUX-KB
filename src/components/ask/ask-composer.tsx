"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { ArrowUp, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION_LENGTH } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { DictatedText } from "./dictated-text";
import { MicButton } from "./mic-button";
import { CHIP, TOUR_TARGET } from "./pulse-classes";
import { ThinkingDots } from "./thinking-dots";
import { useDictation } from "./use-dictation";
import { VoiceWave } from "./voice-wave";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (question: string) => void;
  onStop: () => void;
  busy: boolean;
  offline: boolean;
  /** When the answer is a question back (which project?), its options sit here as chips. */
  choices: readonly { label: string; question: string }[];
  /** False shows it in the page flow, as the chat states page does; the Ask screen floats it. */
  docked?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
  /** Docked above the box, such as the guided tour's controls. */
  header?: ReactNode;
  /** The guided tour's persona, while it types the question in. */
  typist?: string;
  /** Keeps the box open, as it is while a tour plays. */
  open?: boolean;
  /** The choice the guided tour is about to press. */
  highlight?: string;
  /** Voice dictation is offered (off while a guided tour types the questions in). */
  voice?: boolean;
  /** Shows the listening state without a microphone: the chat states page's example. */
  listening?: boolean;
  /** The example's words still being heard, at the end of its question. */
  heard?: string;
}

function placeholder({ busy, offline, expanded, listening }: { busy: boolean; offline: boolean; expanded: boolean; listening: boolean }) {
  // Pulse: a disabled or waiting composer says what's happening instead of going blank.
  if (offline) return "You're offline. I'll be here when you're back…";
  if (busy) return "Thinking…";
  if (listening) return "Listening…";
  return expanded ? "Have we built any education platforms?" : "Ask about past projects…";
}

/**
 * Pulse's floating glass composer, always mounted: one glass surface (no box
 * inside the box). Closed, it's a slim pill; open, the question gets the full
 * width and a tools row below holds the mic and send (AI-native research
 * §4.2). Enter sends, Shift+Enter adds a line, Stop replaces Send while an
 * answer is on its way, and the mic dictates into the box with the browser's
 * own speech recognition (§4.18): a live wave shows the mic hearing you, and
 * your words are written in as you speak.
 */
export function AskComposer({
  value,
  onChange,
  onSend,
  onStop,
  busy,
  offline,
  choices,
  docked = true,
  ref,
  header,
  typist,
  open = false,
  highlight,
  voice = true,
  listening: showListening = false,
  heard: exampleHeard = "",
}: ComposerProps) {
  const [focused, setFocused] = useState(false);
  const dictation = useDictation();
  const listening = dictation.listening || showListening;
  const heard = dictation.listening ? dictation.heard : exampleHeard;
  // Unique ids, so several composers (the chat states page) keep their labels apart.
  const id = useId();
  const inputId = docked ? "ask-question" : `ask-question-${id}`;
  const hintId = `${inputId}-hint`;
  const expanded = open || focused || value.trim() !== "" || busy || choices.length > 0 || listening;
  const canDictate = voice && !busy && !offline;
  const { listening: dictating, stop: stopDictating } = dictation;

  // Esc stops listening wherever focus is; the microphone is never left on.
  useEffect(() => {
    if (!dictating) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      stopDictating();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dictating, stopDictating]);

  function send() {
    if (dictation.listening) dictation.stop();
    onSend(value);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    send();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // IME composition must not send half a word.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  function toggleVoice() {
    if (dictation.listening) dictation.stop();
    else dictation.start(value, onChange);
  }

  const actions = (
    <div className="flex shrink-0 items-center gap-2">
      {(dictation.supported || showListening) && voice && <MicButton listening={listening} disabled={!canDictate && !dictation.listening} onClick={toggleVoice} />}
      {busy ? (
        <Button type="button" size="icon" onClick={onStop} aria-label="Stop" className={SEND_BUTTON}>
          <Square aria-hidden className="size-3.5 fill-current" />
        </Button>
      ) : (
        <Button type="submit" size="icon" disabled={!value.trim() || offline} aria-label="Ask" className={SEND_BUTTON}>
          <ArrowUp aria-hidden strokeWidth={2} />
        </Button>
      )}
    </div>
  );

  return (
    // Only the shell takes clicks, so the page stays scrollable around it.
    <form
      onSubmit={onSubmit}
      className={cn(
        "flex flex-col items-center gap-2",
        docked && "pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-30 px-4 sm:px-6",
      )}
    >
      <Label htmlFor={inputId} className="sr-only">
        Ask about past projects
      </Label>
      {header}
      {/* Compact until someone clicks in, types, is waiting or has choices to pick from; then it opens up. */}
      <div
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
        data-listening={listening || undefined}
        className={cn(
          "glow-stroke pointer-events-auto flex w-full flex-col gap-3 rounded-[1.75rem] border bg-background/50 backdrop-blur-xl transition-[max-width,padding,box-shadow] duration-300 ease-pulse motion-reduce:transition-none",
          expanded ? "max-w-[44.1rem] p-3 sm:p-4" : "max-w-md p-1.5",
        )}
      >
        {choices.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-1" aria-label="Pick a project">
            {choices.map((choice) => (
              <li key={choice.question}>
                <button type="button" className={cn(CHIP, choice.question === highlight && [TOUR_TARGET, "text-foreground"])} onClick={() => onSend(choice.question)} disabled={busy}>
                  {choice.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        {typist && (
          // The tour types as its persona; the dots say someone is at the keys.
          <p className="flex items-center gap-2 px-2 text-xs text-foreground/60">
            {typist} is typing <ThinkingDots />
          </p>
        )}
        {/* One surface: the question sits on the glass itself, with no box of its own inside the shell. */}
        <div className={cn("flex gap-2", expanded ? "flex-col" : "items-center")}>
          {/* While dictating, the words are drawn over the question in the same cell, so they can be shown being written. */}
          <div className="grid w-full min-w-0">
            <Textarea
              ref={ref}
              id={inputId}
              value={value}
              maxLength={MAX_QUESTION_LENGTH}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder({ busy, offline, expanded, listening })}
              aria-describedby={hintId}
              className={cn(
                "resize-none rounded-none border-0 bg-transparent shadow-none [grid-area:1/1] hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent md:text-base",
                // 16px, the chat's body size, which also keeps iOS Safari from zooming into the box.
                expanded ? FIELD_OPEN : "max-h-10 min-h-10 px-3 py-2 text-base",
                listening && "text-transparent caret-transparent",
              )}
              rows={1}
            />
            {listening && <DictatedText text={value} heard={heard} className={FIELD_OPEN} />}
          </div>
          {/* The tools row. The buttons stay in this one place, open or closed: moving them as the box opens
              would lose a click that opened it (the mic pressed while the box was closed). */}
          <div className={cn("flex items-center gap-3", expanded && "justify-end pl-2")}>
            {listening && <VoiceWave live={dictation.listening} />}
            {actions}
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        {listening ? "Listening. Esc or the mic to stop." : ""}
      </p>
      {dictation.error && (
        <p role="alert" className="pointer-events-auto max-w-[44.1rem] text-center text-xs text-foreground/75">
          {dictation.error}
        </p>
      )}
      <p id={hintId} className={cn("pointer-events-auto text-center text-xs text-pulse-muted", !expanded && "sr-only")}>
        <span className="sr-only">Answers come only from our project records. </span>
        {listening ? (
          <>
            <span className="text-pulse-accent">Listening</span> · Esc or the mic to stop · Enter to send
          </>
        ) : (
          <>Enter to send · Shift+Enter for a new line{busy ? " · Esc to stop" : ""}</>
        )}
      </p>
    </form>
  );
}

// The open question's type and padding, shared with the dictated words drawn over it so they line up exactly.
const FIELD_OPEN = "max-h-48 min-h-12 px-2 py-1 text-base";

// Pulse's round ink send: grows a little on hover and presses in, instead of the usual lift.
const SEND_BUTTON = "shadow-none hover:translate-y-0 hover:scale-105 hover:shadow-pulse-soft active:scale-90";
