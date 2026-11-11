"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { ImageViewerProvider } from "@/components/image-viewer/image-viewer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnswerTurn } from "./answer-turn";
import type { SavedTurn } from "@/schemas/chat";
import { announcement, latestSuggestions, turnFromSaved } from "./ask-events";
import { AskComposer } from "./ask-composer";
import { AskWelcome } from "./ask-welcome";
import { ConversationOutline } from "./conversation-outline";
import { JumpToLatest } from "./jump-to-latest";
import { ProjectPanel } from "./project-panel";
import { RecentChats } from "./recent-chats";
import { TOURS, type TourScript } from "./tour/script";
import { TourBar } from "./tour/tour-bar";
import { TourFinish } from "./tour/tour-finish";
import { useTour } from "./tour/use-tour";
import { useAsk } from "./use-ask";
import { useThreadScroll } from "./use-thread-scroll";
import { useOnline } from "./use-online";

/** Height the floating composer and its hint cover at the bottom of the view. */
const COMPOSER_INSET = 150;
/** The tour's bar sits on top of the composer, so while it shows, the covered bottom grows by its height. */
const TOUR_BAR_INSET = 100;

interface AskChatProps {
  starters: readonly string[];
  name?: string;
  preview: boolean;
  /** Admins get a link from the end of a tour to the page with every state. */
  canReviewStates: boolean;
  /** The saved chat the page opened, with its turns; none for a new chat. */
  chat?: { id: string; turns: SavedTurn[] };
  /** Said quietly on the welcome when a chat link didn't open. */
  notice?: string;
}

/**
 * The Ask screen: one conversation on one page (Pulse). `name` is the
 * signed-in person's first name, for the welcome; `preview` marks answers
 * made without Claude, so nobody mistakes them for the agent. A guided tour
 * can play the conversation for you; anything you do yourself takes over.
 */
export function AskChat({ starters, name, preview, canReviewStates, chat, notice }: AskChatProps) {
  const [initialTurns] = useState(() => chat?.turns.map(turnFromSaved) ?? []);
  const { turns, ask, retry, stop, reset, busy, chatId } = useAsk({ initialTurns, chatId: chat?.id });
  const [question, setQuestion] = useState("");
  const [openProject, setOpenProject] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const online = useOnline();
  const guided = useTour({ turns, ask, retry, reset, setQuestion });
  const { tour, active: touring, pause: pauseTour, highlight } = guided;
  const lastTurn = turns.at(-1);
  const { tailRef, endRef, atBottom, jump } = useThreadScroll(lastTurn && { key: lastTurn.key, settled: lastTurn.state !== "streaming" }, {
    composerInset: COMPOSER_INSET + (touring ? TOUR_BAR_INSET : 0),
  });
  const { followUps, choices } = latestSuggestions(turns);

  // Hand focus back to the box when an answer ends, so the next question is one keystroke away;
  // not during a tour, so someone using its controls keeps their place.
  const lastState = lastTurn?.state;
  const inTour = tour !== null;
  useEffect(() => {
    // preventScroll: focusing must not cancel the smooth scroll that brings the new answer into view.
    if (!inTour && lastState && lastState !== "streaming") inputRef.current?.focus({ preventScroll: true });
  }, [lastState, inTour]);

  // Esc stops an answer on its way, or pauses the tour, unless it's closing the project panel.
  useEffect(() => {
    if (!busy && !touring) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || openProject !== null) return;
      if (busy) stop();
      else pauseTour();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, touring, openProject, stop, pauseTour]);

  // Bring what the tour is about to press into view, so watchers see where the "click" lands.
  // Choices sit in the composer, which is always in view.
  useEffect(() => {
    if (!highlight) return;
    const target = document.querySelector<HTMLElement>("[data-tour-target]");
    if (!target || target.closest("form")) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [highlight]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    // Asking your own question ends the tour: the conversation is yours now.
    if (inTour) guided.exit();
    setQuestion("");
    ask(trimmed);
  }

  function type(value: string) {
    // Typing while the tour plays takes over; the tour waits instead of typing over you.
    if (touring && tour?.hold?.reason !== "takeover") guided.holdFor("takeover");
    setQuestion(value);
  }

  function newChat() {
    if (inTour) guided.exit();
    // A screen the server opened for a saved chat is keyed by that chat: going home gives the new chat a fresh
    // screen, so opening the old chat again later loads it instead of reusing a cleared one.
    if (chat) {
      stop();
      router.push("/");
      return;
    }
    reset();
    setQuestion("");
    inputRef.current?.focus({ preventScroll: true });
  }

  function openPanel(slug: string) {
    setOpenProject(slug);
    guided.holdFor("panel");
  }

  function closePanel() {
    setOpenProject(null);
    guided.releaseFor("panel");
  }

  function retryTurn(key: string) {
    // Try again on the turn the tour is waiting on is the same as Resume.
    if (touring && tour?.turnKey === key) guided.resume();
    else void retry(key);
  }

  function askOwn() {
    guided.exit();
    inputRef.current?.focus({ preventScroll: true });
  }

  const startTour = (script: TourScript) => guided.start(script);

  return (
    // One image viewer for every screen on the Ask screen; "Open <project>" in it opens the panel.
    <ImageViewerProvider onOpenProject={openPanel}>
      {/* Pulse's single 840px column. */}
      <div className="mx-auto flex w-full max-w-[52.5rem] flex-1 flex-col gap-8">
        {/* Past chats are one click away from anywhere on the screen, before the first question too. */}
        <div className="flex items-center justify-between gap-4">
          <RecentChats
            currentChatId={chatId}
            onCurrentDeleted={newChat}
            onOpenChange={(open) => (open ? guided.holdFor("panel") : guided.releaseFor("panel"))}
          />
          {turns.length > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={newChat}>
              <Plus aria-hidden />
              New chat
            </Button>
          )}
        </div>
        {turns.length === 0 ? (
          <AskWelcome
            name={name}
            preview={preview}
            starters={starters}
            onAsk={send}
            tours={{ scripts: TOURS, onStart: startTour, playing: touring }}
            notice={notice}
          />
        ) : (
          <>
            <h1 className="sr-only">Ask about projects</h1>
            <ol className="flex flex-col gap-8" aria-label="Conversation">
              {turns.map((turn) => (
                <AnswerTurn
                  key={turn.key}
                  turn={turn}
                  onOpenProject={openPanel}
                  onAsk={send}
                  onRetry={retryTurn}
                  followUps={turn === lastTurn ? followUps : []}
                  busy={busy}
                  highlight={turn === lastTurn ? highlight : undefined}
                />
              ))}
            </ol>
            {tour?.phase === "finished" && (
              <TourFinish script={tour.script} canReviewStates={canReviewStates} onAskOwn={askOwn} onReplay={() => startTour(tour.script)} onShown={jump} />
            )}
            <div ref={tailRef} aria-hidden className="-mt-8 h-px" />
          </>
        )}

        <ProjectPanel slug={openProject} onClose={closePanel} />

        {/* One polite announcement per change of state, never the streamed text itself (AI-native rule 19). */}
        <p role="status" className="sr-only">
          {announcement(lastTurn)}
        </p>
        {/* Room for the floating composer (and the tour's bar), with the end marker after it, so following the thread shows the whole last answer. */}
        <div aria-hidden className={cn("shrink-0", touring ? "h-80" : "h-52")} />
        <div ref={endRef} aria-hidden className="-mt-8 h-px" />

        {turns.length > 0 && !atBottom && <JumpToLatest onJump={jump} raised={touring} />}
        {/* For long chats: a line per question on the right edge, to preview and jump to any exchange. */}
        <ConversationOutline turns={turns} />
        <AskComposer
          ref={inputRef}
          value={question}
          onChange={type}
          onSend={send}
          onStop={stop}
          busy={busy}
          offline={!online}
          choices={choices}
          header={
            touring &&
            tour && (
              <TourBar
                tour={tour}
                readMs={guided.readMs}
                canSkip={guided.canSkip}
                onPause={pauseTour}
                onResume={guided.resume}
                onNext={guided.next}
                onExit={guided.exit}
              />
            )
          }
          typist={guided.typist}
          open={touring}
          voice={!touring}
          highlight={highlight}
        />
      </div>
    </ImageViewerProvider>
  );
}
