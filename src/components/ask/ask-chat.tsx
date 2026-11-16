"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageViewerProvider } from "@/components/image-viewer/image-viewer";
import { AnswerTurn } from "./answer-turn";
import type { SavedTurn } from "@/schemas/chat";
import { announcement, latestSuggestions, turnFromSaved } from "./ask-events";
import { AskComposer } from "./ask-composer";
import { AskWelcome } from "./ask-welcome";
import { ChatActions } from "./chat-actions";
import { ConversationOutline } from "./conversation-outline";
import { JumpToLatest } from "./jump-to-latest";
import { ProjectPanel } from "./project-panel";
import { RecentChats, type RecentChatsHandle } from "./recent-chats";
import { useAsk } from "./use-ask";
import { useThreadScroll } from "./use-thread-scroll";
import { useOnline } from "./use-online";

/** Height the floating composer and its hint cover at the bottom of the view. */
const COMPOSER_INSET = 150;

interface AskChatProps {
  starters: readonly string[];
  name?: string;
  preview: boolean;
  /** The saved chat the page opened, with its turns; none for a new chat. */
  chat?: { id: string; turns: SavedTurn[] };
  /** Said quietly on the welcome when a chat link didn't open. */
  notice?: string;
}

/**
 * The Ask screen: one conversation on one page (Pulse). `name` is the
 * signed-in person's first name, for the welcome; `preview` marks answers
 * made without Claude, so nobody mistakes them for the agent.
 */
export function AskChat({ starters, name, preview, chat, notice }: AskChatProps) {
  const [initialTurns] = useState(() => chat?.turns.map(turnFromSaved) ?? []);
  const { turns, ask, retry, stop, reset, busy, chatId } = useAsk({ initialTurns, chatId: chat?.id });
  const [question, setQuestion] = useState("");
  const [openProject, setOpenProject] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recentChats = useRef<RecentChatsHandle>(null);
  const router = useRouter();
  const online = useOnline();
  const lastTurn = turns.at(-1);
  const { tailRef, endRef, atBottom, jump } = useThreadScroll(lastTurn && { key: lastTurn.key, settled: lastTurn.state !== "streaming" }, {
    composerInset: COMPOSER_INSET,
  });
  const { followUps, choices } = latestSuggestions(turns);

  // Hand focus back to the box when an answer ends, so the next question is one keystroke away.
  const lastState = lastTurn?.state;
  useEffect(() => {
    // preventScroll: focusing must not cancel the smooth scroll that brings the new answer into view.
    if (lastState && lastState !== "streaming") inputRef.current?.focus({ preventScroll: true });
  }, [lastState]);

  // Esc stops an answer on its way, unless it's closing the project panel.
  useEffect(() => {
    if (!busy) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || openProject !== null) return;
      stop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, openProject, stop]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setQuestion("");
    ask(trimmed);
  }

  function newChat() {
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

  return (
    // One image viewer for every screen on the Ask screen; "Open <project>" in it opens the panel.
    <ImageViewerProvider onOpenProject={setOpenProject}>
      {/* Pulse's single 840px column. */}
      <div className="mx-auto flex w-full max-w-[52.5rem] flex-1 flex-col gap-8">
        {/* Past chats and a new one stay within reach however long the chat gets: a rail on large screens,
            the header on phones, and ⌘/Ctrl+K and ⌘/Ctrl+Shift+O everywhere. */}
        <ChatActions onHistory={() => recentChats.current?.open()} onNewChat={newChat} canStartNew={turns.length > 0} />
        <RecentChats ref={recentChats} currentChatId={chatId} onCurrentDeleted={newChat} />
        {turns.length === 0 ? (
          <AskWelcome name={name} preview={preview} starters={starters} onAsk={send} notice={notice} />
        ) : (
          <>
            <h1 className="sr-only">Ask about projects</h1>
            <ol className="flex flex-col gap-8" aria-label="Conversation">
              {turns.map((turn) => (
                <AnswerTurn
                  key={turn.key}
                  turn={turn}
                  onOpenProject={setOpenProject}
                  onAsk={send}
                  onRetry={(key) => void retry(key)}
                  followUps={turn === lastTurn ? followUps : []}
                  busy={busy}
                />
              ))}
            </ol>
            <div ref={tailRef} aria-hidden className="-mt-8 h-px" />
          </>
        )}

        <ProjectPanel slug={openProject} onClose={() => setOpenProject(null)} />

        {/* One polite announcement per change of state, never the streamed text itself (AI-native rule 19). */}
        <p role="status" className="sr-only">
          {announcement(lastTurn)}
        </p>
        {/* Room for the floating composer, with the end marker after it, so following the thread shows the whole last answer. */}
        <div aria-hidden className="h-52 shrink-0" />
        <div ref={endRef} aria-hidden className="-mt-8 h-px" />

        {turns.length > 0 && !atBottom && <JumpToLatest onJump={jump} />}
        {/* For long chats: a line per question on the right edge, to preview and jump to any exchange. */}
        <ConversationOutline turns={turns} />
        <AskComposer
          ref={inputRef}
          value={question}
          onChange={setQuestion}
          onSend={send}
          onStop={stop}
          busy={busy}
          offline={!online}
          choices={choices}
        />
      </div>
    </ImageViewerProvider>
  );
}
