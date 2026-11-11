import { ArrowDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Shown only while the end of the conversation is out of view; one tap goes
 * to the newest answer's end. `raised` lifts it clear of the guided tour's bar.
 */
export function JumpToLatest({ onJump, raised = false }: { onJump: () => void; raised?: boolean }) {
  return (
    // At the column's right edge, clear of answers and follow-ups, which start at the left.
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-30 mx-auto flex w-full max-w-[52.5rem] justify-end px-4 sm:px-6",
        // The tour's bar wraps to more lines on phones, so it stands taller there.
        raised
          ? "bottom-[calc(18.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(17rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(10.5rem+env(safe-area-inset-bottom))]",
      )}
    >
      <button
        type="button"
        onClick={onJump}
        className="pointer-events-auto inline-flex min-h-9 animate-in items-center gap-1.5 rounded-full border bg-background/90 px-4 py-2 text-sm text-foreground/80 shadow-pulse-soft backdrop-blur-xl transition-all duration-300 ease-pulse fade-in-0 outline-none hover:-translate-y-0.5 hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <ArrowDown aria-hidden className="size-4" />
        Jump to latest
      </button>
    </div>
  );
}
