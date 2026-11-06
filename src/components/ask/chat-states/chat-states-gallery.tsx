"use client";

import { useState, useSyncExternalStore } from "react";
import { STARTER_QUESTIONS } from "@/lib/constants";
import { AnswerTurn } from "../answer-turn";
import { latestSuggestions } from "../ask-events";
import { AskComposer } from "../ask-composer";
import { AskWelcome } from "../ask-welcome";
import { ProjectPanel } from "../project-panel";
import { EYEBROW } from "../pulse-classes";
import { chatStateGroups } from "./fixtures";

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
  { title: "Typing", note: "Send lights up; Enter sends, Shift+Enter adds a line.", value: "Who worked on Admitly?", busy: false, offline: false, choices: [] },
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
    <div className="flex flex-col gap-14">
      <nav aria-label="States on this page" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {[{ id: "welcome", title: "Welcome" }, ...groups, { id: "composer", title: "Composer" }].map((group) => (
          <a key={group.id} href={`#${group.id}`} className="text-foreground/70 underline decoration-border underline-offset-4 hover:text-foreground">
            {group.title}
          </a>
        ))}
      </nav>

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
            />
          </Example>
        ))}
      </section>

      <ProjectPanel slug={openProject} onClose={() => setOpenProject(null)} />
    </div>
  );
}
