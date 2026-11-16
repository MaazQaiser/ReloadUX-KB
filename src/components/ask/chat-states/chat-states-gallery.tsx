"use client";

import { useState, useSyncExternalStore } from "react";
import { ImageViewerProvider } from "@/components/image-viewer/image-viewer";
import { STARTER_QUESTIONS } from "@/lib/constants";
import { AnswerTurn } from "../answer-turn";
import { latestSuggestions } from "../ask-events";
import { AskComposer } from "../ask-composer";
import { AskWelcome } from "../ask-welcome";
import { ProjectPanel } from "../project-panel";
import { EYEBROW } from "../pulse-classes";
import { SEHAR_JOURNEY } from "../tour/script";
import { TourBar } from "../tour/tour-bar";
import { TourFinish } from "../tour/tour-finish";
import { RecentChatsBody } from "../recent-chats";
import { chatStateGroups } from "./fixtures";
import { recentChatsExamples } from "./recent-fixtures";
import { tourExamples } from "./tour-fixtures";
import { LinkPreviews } from "./link-previews";
import { TypeScale } from "./type-scale";

// The waiting and countdown examples depend on the clock, so they render in the browser only;
// the server sends a placeholder and the two never disagree.
let clientNow: number | undefined;
const getNow = () => (clientNow ??= Date.now());
const noSubscription = () => () => {};

const noop = () => {};

function Example({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t pt-6" aria-label={title}>
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-medium">{title}</h3>
        <p className="text-sm text-foreground/60">{note}</p>
      </div>
      {children}
    </section>
  );
}

const COMPOSER_STATES = [
  { title: "Ready", note: "Compact until focused; the placeholder shows the kind of question that works.", value: "", busy: false, offline: false, choices: [] },
  { title: "Typing", note: "One glass surface: the question on top, then the tools row with the mic and send. Enter sends, Shift+Enter adds a line.", value: "Who worked on Admitly?", busy: false, offline: false, choices: [] },
  {
    title: "Listening",
    note: "Voice dictation: the mic fills with the Pulse gradient and ripples, a live wave follows your voice, and your words are written in as you speak, the ones still being heard in violet. Nothing sends until Enter; Esc or the mic stops.",
    value: "Have we built a healthcare chatbot",
    heard: "healthcare chatbot",
    busy: false,
    offline: false,
    choices: [],
    listening: true,
  },
  { title: "Thinking", note: "Stop replaces Send; Esc also stops. The placeholder says what's happening.", value: "", busy: true, offline: false, choices: [] },
  { title: "Offline", note: "Sending is off until the connection is back.", value: "", busy: false, offline: true, choices: [] },
  {
    title: "Which project?",
    note: "A question back puts its choices here as chips; free text still works.",
    value: "",
    busy: false,
    offline: false,
    choices: ["Shiftready", "Fluentry", "Admitly"].map((name) => ({ label: name, question: `Tell me everything about ${name}` })),
  },
] as const;

/**
 * Every state of the Ask chat on one page, drawn by the real components with
 * example data, so design review never has to wait for a state to happen.
 * Nothing here is saved: buttons that would ask or retry do nothing.
 */
export function ChatStatesGallery() {
  const now = useSyncExternalStore(noSubscription, getNow, () => null);
  const [openProject, setOpenProject] = useState<string | null>(null);
  if (now === null) return <p className="text-sm text-foreground/60">Loading the examples…</p>;
  const groups = chatStateGroups(now);

  return (
    <ImageViewerProvider onOpenProject={setOpenProject}>
      <div className="flex flex-col gap-14">
        <nav aria-label="States on this page" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {[{ id: "type", title: "Type scale" }, { id: "link-previews", title: "Link previews" }, { id: "welcome", title: "Welcome" }, ...groups, { id: "composer", title: "Composer" }, { id: "recent", title: "Recent chats" }, { id: "tour", title: "Guided tour" }].map((group) => (
            <a key={group.id} href={`#${group.id}`} className="text-foreground/70 underline decoration-border underline-offset-4 hover:text-foreground">
              {group.title}
            </a>
          ))}
        </nav>

        <TypeScale />

        <LinkPreviews />

        <section id="welcome" aria-labelledby="welcome-title" className="flex scroll-mt-24 flex-col gap-6">
          <h2 id="welcome-title" className={EYEBROW}>
            Welcome
          </h2>
          <div className="rounded-3xl border p-6">
            <AskWelcome name="Sehar" preview starters={STARTER_QUESTIONS} onAsk={noop} />
          </div>
        </section>

        {groups.map((group) => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="flex scroll-mt-24 flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 id={`${group.id}-title`} className={EYEBROW}>
                {group.title}
              </h2>
              <p className="text-sm text-foreground/70">{group.description}</p>
            </div>
            {group.examples.map((example) => (
              <Example key={example.id} title={example.title} note={example.note}>
                <ol className="flex flex-col gap-8" aria-label={`${example.title} example`}>
                  <AnswerTurn
                    turn={example.turn}
                    onOpenProject={setOpenProject}
                    onAsk={noop}
                    onRetry={noop}
                    followUps={latestSuggestions([example.turn]).followUps}
                    busy={false}
                    fixedWaitMs={example.waitMs}
                  />
                </ol>
              </Example>
            ))}
          </section>
        ))}

        <section id="composer" aria-labelledby="composer-title" className="flex scroll-mt-24 flex-col gap-6">
          <h2 id="composer-title" className={EYEBROW}>
            Composer
          </h2>
          {COMPOSER_STATES.map((state) => (
            <Example key={state.title} title={state.title} note={state.note}>
              <AskComposer
                docked={false}
                value={state.value}
                onChange={noop}
                onSend={noop}
                onStop={noop}
                busy={state.busy}
                offline={state.offline}
                choices={state.choices}
                listening={"listening" in state && state.listening}
                heard={"heard" in state ? state.heard : undefined}
              />
            </Example>
          ))}
        </section>

        <section id="recent" aria-labelledby="recent-title" className="flex scroll-mt-24 flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 id="recent-title" className={EYEBROW}>
              Recent chats
            </h2>
            <p className="text-sm text-foreground/70">The panel of saved chats, opened from the top of the Ask screen. Private to each person, kept until they delete one.</p>
          </div>
          {recentChatsExamples(now).map((example) => (
            <Example key={example.id} title={example.title} note={example.note}>
              <div className="max-w-md rounded-3xl border">
                <RecentChatsBody
                  load={example.load}
                  currentChatId={example.currentChatId}
                  modes={example.modes ?? {}}
                  onMode={noop}
                  onOpen={noop}
                  onRenamed={noop}
                  onDeleted={noop}
                  onRetry={noop}
                  onOlder={noop}
                  autoFocus={false}
                />
              </div>
            </Example>
          ))}
        </section>

        <section id="tour" aria-labelledby="tour-title" className="flex scroll-mt-24 flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 id="tour-title" className={EYEBROW}>
              Guided tour
            </h2>
            <p className="text-sm text-foreground/70">
              Sehar&apos;s journey plays the conversation for you from the welcome&apos;s first suggestion: the bar above the composer in every state, then the
              end card.
            </p>
          </div>
          {tourExamples(now).map((example) => (
            <Example key={example.id} title={example.title} note={example.note}>
              <AskComposer
                docked={false}
                value={example.composer.value}
                onChange={noop}
                onSend={noop}
                onStop={noop}
                busy={example.composer.busy ?? false}
                offline={example.tour.hold?.reason === "blocked" && example.tour.hold.code === "offline"}
                choices={example.composer.choices ?? []}
                highlight={example.composer.highlight}
                typist={example.composer.typist}
                open
                header={
                  <TourBar
                    tour={example.tour}
                    readMs={example.readMs}
                    canSkip={example.canSkip}
                    onPause={noop}
                    onResume={noop}
                    onNext={noop}
                    onExit={noop}
                    announce={false}
                  />
                }
              />
            </Example>
          ))}
          <Example title="Finished" note="At the end of the thread, with focus moved to its heading; admins also get a link to this page.">
            <TourFinish script={SEHAR_JOURNEY} canReviewStates onAskOwn={noop} onReplay={noop} inPlace />
          </Example>
        </section>

        <ProjectPanel slug={openProject} onClose={() => setOpenProject(null)} />
      </div>
    </ImageViewerProvider>
  );
}
