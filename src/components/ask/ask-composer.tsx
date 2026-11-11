"use client";

import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { ArrowUp, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION_LENGTH } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { CHIP, TOUR_TARGET } from "./pulse-classes";
import { ThinkingDots } from "./thinking-dots";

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
}

function placeholder({ busy, offline, expanded }: { busy: boolean; offline: boolean; expanded: boolean }) {
  // Pulse: a disabled or waiting composer says what's happening instead of going blank.
  if (offline) return "You're offline. I'll be here when you're back…";
  if (busy) return "Thinking…";
  return expanded ? "Have we built any education platforms?" : "Ask about past projects…";
}

/**
 * Pulse's floating glass composer, always mounted. Enter sends, Shift+Enter
 * adds a line, Stop replaces Send while an answer is on its way, and a scope
 * line says where answers come from (AI-native research §4.1).
 */
export function AskComposer({ value, onChange, onSend, onStop, busy, offline, choices, docked = true, ref, header, typist, open = false, highlight }: ComposerProps) {
  const [focused, setFocused] = useState(false);
  // Unique ids, so several composers (the chat states page) keep their labels apart.
  const id = useId();
  const inputId = docked ? "ask-question" : `ask-question-${id}`;
  const hintId = `${inputId}-hint`;
  const expanded = open || focused || value.trim() !== "" || busy || choices.length > 0;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    onSend(value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // IME composition must not send half a word.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSend(value);
    }
  }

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
        {/* No stroke of its own: the shell's glow stroke frames it and brightens while typing, so one edge is enough. */}
        <div className="flex items-end gap-2 rounded-3xl bg-muted p-1.5">
          <Textarea
            ref={ref}
            id={inputId}
            value={value}
            maxLength={MAX_QUESTION_LENGTH}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder({ busy, offline, expanded })}
            aria-describedby={hintId}
            className="max-h-48 min-h-10 resize-none rounded-none border-0 bg-transparent px-3 py-2.5 text-sm hover:bg-transparent focus-visible:ring-0 md:text-sm"
            rows={1}
          />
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
      </div>
      <p id={hintId} className={cn("pointer-events-auto text-center text-xs text-pulse-muted", !expanded && "sr-only")}>
        Answers come only from our project records. Enter to send, Shift+Enter for a new line{busy ? ", Esc to stop" : ""}.
      </p>
    </form>
  );
}

// Pulse's round ink send: grows a little on hover and presses in, instead of the usual lift.
const SEND_BUTTON = "shadow-none hover:translate-y-0 hover:scale-105 hover:shadow-pulse-soft active:scale-90";
