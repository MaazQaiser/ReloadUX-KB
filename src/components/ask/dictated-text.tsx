"use client";

import { useEffect, useRef } from "react";
import { splitHeard } from "@/lib/dictation";
import { cn } from "@/lib/utils";

/**
 * While dictating, the question's words drawn over the box: the settled ones in
 * ink, the ones still being heard in violet, and a violet caret where the next
 * word lands, so you can watch your words being written. It copies the
 * question's own type and padding (`className`), and sits in the same grid
 * cell; the question underneath goes clear meanwhile but stays the real field.
 */
export function DictatedText({ text, heard, className }: { text: string; heard: string; className: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { settled, hearing } = splitHeard(text, heard);

  // A long dictation keeps its newest words in view.
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [text]);

  return (
    <div ref={box} aria-hidden data-dictated className={cn(className, "pointer-events-none overflow-hidden wrap-break-word whitespace-pre-wrap [grid-area:1/1]")}>
      {settled}
      {hearing && (
        <span data-hearing className="text-pulse-accent">
          {hearing}
        </span>
      )}
      {text && <span className="dictation-caret" />}
    </div>
  );
}
