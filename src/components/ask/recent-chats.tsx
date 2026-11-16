"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { listRecentChatsAction, type RecentChat } from "@/app/(app)/chat-actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetEyebrow, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { groupChats } from "@/lib/chat-groups";
import { RecentChatRow, type RowMode } from "./recent-chat-row";
import { RECORD_EYEBROW } from "./pulse-classes";
import { ThinkingDots } from "./thinking-dots";

export type RecentChatsLoad =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; chats: RecentChat[]; more: boolean; now: number; loadingMore: boolean };

const LOAD_ERROR = "Your chats couldn't load. Nothing was lost.";

/** Opens the panel from anywhere: the rail, the header, or ⌘/Ctrl+K. */
export interface RecentChatsHandle {
  open: () => void;
}

interface RecentChatsProps {
  ref?: Ref<RecentChatsHandle>;
  /** The chat on screen, marked in the list. */
  currentChatId?: string;
  /** The open chat was deleted: the screen starts a new one. */
  onCurrentDeleted: () => void;
  /** Opening the panel pauses a guided tour, as the project panel does. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * The person's saved chats, newest first, in a panel from the left (Pulse's
 * one column stays as it is). Loaded fresh each time it opens, so a chat
 * started a moment ago is already there. It has no button of its own: the
 * chat rail, the header and ⌘/Ctrl+K open it (chat-actions.tsx), and closing
 * it hands focus back to whatever opened it.
 */
export function RecentChats({ ref, currentChatId, onCurrentDeleted, onOpenChange }: RecentChatsProps) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const [load, setLoad] = useState<RecentChatsLoad>({ state: "idle" });
  const [modes, setModes] = useState<Record<string, RowMode>>({});

  async function fetchFirst() {
    setLoad({ state: "loading" });
    const result = await listRecentChatsAction({}).catch(() => null);
    setLoad(result?.ok ? { state: "ready", chats: result.chats, more: result.more, now: Date.now(), loadingMore: false } : { state: "error", message: result?.ok === false ? result.message : LOAD_ERROR });
  }

  async function fetchOlder() {
    if (load.state !== "ready") return;
    const last = load.chats.at(-1);
    setLoad({ ...load, loadingMore: true });
    const result = await listRecentChatsAction({ before: last?.lastTurnAt }).catch(() => null);
    setLoad(result?.ok ? { ...load, chats: [...load.chats, ...result.chats], more: result.more, loadingMore: false } : { ...load, loadingMore: false });
  }

  function changeOpen(next: boolean) {
    setOpen(next);
    onOpenChange?.(next);
    if (next) {
      setModes({});
      void fetchFirst();
    }
  }

  useImperativeHandle(ref, () => ({
    open: () => {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      changeOpen(true);
    },
  }));

  function update(change: (chats: RecentChat[]) => RecentChat[]) {
    setLoad((current) => (current.state === "ready" ? { ...current, chats: change(current.chats) } : current));
  }

  const editing = Object.values(modes).some((mode) => mode !== "idle");

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetContent
        side="left"
        aria-describedby="recent-chats-description"
        // Back to the button (or the box) that opened it, wherever that was.
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus();
        }}
        // Esc while renaming or asking to delete cancels that, leaving the panel open; the next Esc closes it.
        onEscapeKeyDown={(event) => {
          if (!editing) return;
          event.preventDefault();
          setModes({});
        }}
      >
        <SheetHeader>
          <SheetEyebrow>Your chats</SheetEyebrow>
          <SheetTitle>Recent chats</SheetTitle>
          <SheetDescription id="recent-chats-description">Newest first. Only you can see them.</SheetDescription>
        </SheetHeader>
        <RecentChatsBody
          load={load}
          currentChatId={currentChatId}
          modes={modes}
          onMode={(id, mode) => setModes((all) => ({ ...all, [id]: mode }))}
          onOpen={() => changeOpen(false)}
          onRenamed={(id, title) => update((chats) => chats.map((item) => (item.id === id ? { ...item, title } : item)))}
          onDeleted={(id) => {
            update((chats) => chats.filter((item) => item.id !== id));
            // Its row is gone, so is its "asking first" state; otherwise Esc would stay blocked.
            setModes((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
            if (id === currentChatId) onCurrentDeleted();
          }}
          onRetry={() => void fetchFirst()}
          onOlder={() => void fetchOlder()}
        />
      </SheetContent>
    </Sheet>
  );
}

interface BodyProps {
  load: RecentChatsLoad;
  currentChatId?: string;
  modes: Record<string, RowMode>;
  onMode: (id: string, mode: RowMode) => void;
  onOpen: () => void;
  onRenamed: (id: string, title: string) => void;
  onDeleted: (id: string) => void;
  onRetry: () => void;
  onOlder: () => void;
  /** Off on the chat states page, where examples mustn't pull focus. */
  autoFocus?: boolean;
}

/** The list itself in each state: loading, couldn't load, empty, and the grouped chats. The chat states page draws it too. */
export function RecentChatsBody({ load, currentChatId, modes, onMode, onOpen, onRenamed, onDeleted, onRetry, onOlder, autoFocus = true }: BodyProps) {
  return (
    // The sheet's inset, so the list lines up with the header above it.
    <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
      {(load.state === "loading" || load.state === "idle") && (
        <p className="flex items-center gap-2 text-sm text-foreground/70" role="status">
          Loading your chats <ThinkingDots />
        </p>
      )}
      {load.state === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm">{load.message}</p>
          <Button type="button" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {load.state === "ready" && load.chats.length === 0 && (
        <p className="text-sm text-foreground/70">No saved chats yet. Your conversations will appear here.</p>
      )}
      {load.state === "ready" && load.chats.length > 0 && (
        <nav aria-label="Saved chats" className="flex flex-col gap-8">
          {groupChats(load.chats, new Date(load.now)).map((group) => (
            <section key={group.label} aria-label={group.label} className="flex flex-col gap-3">
              {/* The project page's small caps, over ruled rows like its Team list. */}
              <h3 className={RECORD_EYEBROW}>{group.label}</h3>
              <ul className="border-t border-pulse-rule">
                {group.chats.map((chat) => (
                  <RecentChatRow
                    key={chat.id}
                    chat={chat}
                    now={load.now}
                    current={chat.id === currentChatId}
                    mode={modes[chat.id] ?? "idle"}
                    onMode={(mode) => onMode(chat.id, mode)}
                    onOpen={onOpen}
                    onRenamed={(title) => onRenamed(chat.id, title)}
                    onDeleted={() => onDeleted(chat.id)}
                    autoFocus={autoFocus}
                  />
                ))}
              </ul>
            </section>
          ))}
          {load.more && (
            <Button type="button" variant="ghost" size="sm" className="self-start" onClick={onOlder} disabled={load.loadingMore}>
              {load.loadingMore ? "Loading…" : "Show older"}
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}

