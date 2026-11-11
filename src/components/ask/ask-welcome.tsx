import { UserAvatar } from "@/components/auth/user-avatar";
import { PreviewBadge } from "@/components/preview-badge";
import { CHIP } from "./pulse-classes";
import type { TourScript } from "./tour/script";

/**
 * The empty Ask screen: a quiet greeting and a few starters that show the
 * kinds of question that work (AI-native research rule 7). The composer is
 * the hero; there are no pop-up tours or promos. A guided tour is offered as
 * one more suggestion and only plays when someone picks it.
 */
export function AskWelcome({
  name,
  preview,
  starters,
  onAsk,
  tours,
  notice,
}: {
  name?: string;
  preview: boolean;
  starters: readonly string[];
  onAsk: (question: string) => void;
  /** Guided tours to offer first, one per persona, and what starts one. */
  tours?: { scripts: readonly TourScript[]; onStart: (script: TourScript) => void; playing: boolean };
  /** A quiet line above the greeting, such as "That chat isn't available." */
  notice?: string;
}) {
  return (
    // The welcome fills the space above the composer until the first question.
    <section
      aria-labelledby="ask-welcome"
      className="flex flex-1 animate-in flex-col justify-center gap-10 py-6 duration-500 ease-pulse fade-in-0 slide-in-from-bottom-5 sm:py-12 motion-reduce:animate-none"
    >
      <div className="flex flex-col items-start gap-4">
        {notice && (
          <p role="status" className="text-sm text-foreground/60">
            {notice}
          </p>
        )}
        {preview && <PreviewBadge />}
        <h1 id="ask-welcome" className="font-heading text-3xl leading-tight italic sm:text-4xl md:text-5xl">
          {name ? (
            <>
              Hey <span className="rx-gradient-text pr-1">{name}</span>, I&apos;m here to help.
            </>
          ) : (
            "Hi, I'm here to help."
          )}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-foreground/60">
          Ask whether we&apos;ve done something before, and I&apos;ll show the projects, their screens, who worked on them and the links.
        </p>
      </div>
      {/* One swipeable row on phones so the suggestions stay above the composer; wrapped from sm up. */}
      <ul
        aria-label="Suggestions"
        className="-mx-4 flex w-[calc(100%+2rem)] max-w-none snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-2 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {tours?.scripts.map((script) => (
          <li key={script.id} className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => tours.onStart(script)}
              disabled={tours.playing}
              aria-label={`Watch ${script.title}: a ${script.minutes}-minute guided tour of the chat as ${script.persona.role.toLowerCase()}`}
              className={`${CHIP} gap-2 border-foreground/25 pl-1.5 whitespace-nowrap text-foreground`}
            >
              <span aria-hidden>
                <UserAvatar name={script.persona.name} className="size-6" />
              </span>
              Watch {script.title}
              <span className="text-foreground/50">· {script.minutes} min</span>
            </button>
          </li>
        ))}
        {starters.map((starter) => (
          <li key={starter} className="shrink-0 snap-start">
            <button type="button" onClick={() => onAsk(starter)} className={`${CHIP} whitespace-nowrap`}>
              {starter}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
