import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The composer mic: a plain icon at rest, with a 40px round hit area that
 * tints on hover, so it sits quietly beside the ink send. While listening it
 * fills with the Pulse gradient and sends out a soft violet ripple, so it's
 * unmistakably on; under reduced motion the ripple holds still.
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
        "grid size-10 shrink-0 place-items-center rounded-full text-foreground/60 transition-colors duration-300 ease-pulse outline-none",
        "hover:enabled:bg-muted hover:enabled:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-30",
        listening && "mic-listening text-white hover:enabled:text-white",
      )}
    >
      <Mic aria-hidden className="size-[18px]" strokeWidth={2} />
    </button>
  );
}
