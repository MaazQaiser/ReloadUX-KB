import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pulse's composer mic (03-components: Composer mic): a round 40px button with
 * a hairline. While listening its outline turns into the Pulse gradient and
 * breathes (01-design-language §5); under reduced motion it stays still.
 */
export function MicButton({ listening, disabled = false, onClick }: { listening: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      // Pressing it doesn't take focus: focus would open a closed box and move the mic from under the pointer,
      // losing the click. It also keeps the cursor in the question, so it can be edited while dictating.
      onMouseDown={(event) => event.preventDefault()}
      disabled={disabled}
      aria-pressed={listening}
      aria-label={listening ? "Stop voice input" : "Start voice input"}
      title={listening ? "Stop voice input" : "Voice input. Your browser turns speech into text."}
      className={cn(
        "relative grid size-10 shrink-0 place-items-center rounded-full border text-foreground/70 transition-colors duration-300 ease-pulse outline-none",
        "hover:enabled:bg-muted hover:enabled:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-30",
        listening && "mic-listening border-transparent text-foreground",
      )}
    >
      <Mic aria-hidden className="size-4" strokeWidth={2} />
    </button>
  );
}
