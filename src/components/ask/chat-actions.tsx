"use client";

import { useEffect, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { History, SquarePen } from "lucide-react";
import { chatShortcut, shortcutAria, shortcutLabel, type ChatShortcut } from "@/lib/chat-shortcuts";
import { cn } from "@/lib/utils";

/**
 * Recent chats and New chat, always within reach, where every leading chat
 * app keeps them (Jakob's law): on large screens a slim rail on the left edge,
 * beside the side the chats panel opens from; on phones and tablets two icons
 * in the header, history at the far left and New chat by the account. Both
 * also answer to ⌘/Ctrl+K and ⌘/Ctrl+Shift+O.
 */

interface ChatActionsProps {
  onHistory: () => void;
  onNewChat: () => void;
  /** False on an empty chat, where New chat has nothing to clear. */
  canStartNew: boolean;
}

const noSubscription = () => () => {};
const isMac = () => /Mac|iPhone|iPad/i.test(navigator.userAgent);
// The header's slots (app-header.tsx); only the Ask screen fills them.
const startSlot = () => document.getElementById("header-chat-start");
const endSlot = () => document.getElementById("header-chat-end");

// A dialog already has the screen (the project panel, Recent chats, the image viewer): shortcuts wait.
const dialogOpen = () => document.querySelector('[role="dialog"][data-state="open"], [role="dialog"][aria-modal="true"]') !== null;

export function ChatActions({ onHistory, onNewChat, canStartNew }: ChatActionsProps) {
  const mac = useSyncExternalStore(noSubscription, isMac, () => true);
  const start = useSyncExternalStore(noSubscription, startSlot, () => null);
  const end = useSyncExternalStore(noSubscription, endSlot, () => null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const shortcut = chatShortcut(event);
      if (!shortcut || event.repeat || dialogOpen()) return;
      event.preventDefault();
      if (shortcut === "history") onHistory();
      else if (canStartNew) onNewChat();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onHistory, onNewChat, canStartNew]);

  const history = { label: "Recent chats", shortcut: "history", icon: History, onClick: onHistory } as const;
  const newChat = {
    label: "New chat",
    shortcut: "new",
    icon: SquarePen,
    onClick: onNewChat,
    disabled: !canStartNew,
    disabledTip: "Already a new chat",
  } as const;

  return (
    <>
      {/* Large screens: the rail, under the header and clear of the 840px column. */}
      <nav aria-label="Chats" className="fixed top-[5.5rem] left-4 z-20 hidden flex-col gap-2 lg:flex">
        <ActionButton {...history} mac={mac} place="rail" />
        <ActionButton {...newChat} mac={mac} place="rail" />
      </nav>
      {/* Phones and tablets: the header, as chat apps do on mobile. */}
      {start && createPortal(<ActionButton {...history} mac={mac} place="header-start" />, start)}
      {end && createPortal(<ActionButton {...newChat} mac={mac} place="header-end" />, end)}
    </>
  );
}

interface ActionButtonProps {
  label: string;
  shortcut: ChatShortcut;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  onClick: () => void;
  disabled?: boolean;
  disabledTip?: string;
  mac: boolean;
  /** The rail, or the header's left or right end (its tooltip stays on screen either way). */
  place: "rail" | "header-start" | "header-end";
}

/**
 * An icon button with a tooltip that shows on hover and on keyboard focus
 * (NN/g: an icon alone needs its words). Disabled stays focusable
 * (aria-disabled), so its tooltip can still say why.
 */
function ActionButton({ label, shortcut, icon: Icon, onClick, disabled = false, disabledTip, mac, place }: ActionButtonProps) {
  const rail = place === "rail";
  return (
    <button
      type="button"
      aria-label={label}
      aria-keyshortcuts={shortcutAria(shortcut)}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) onClick();
      }}
      className={cn(
        "group relative grid shrink-0 place-items-center rounded-full text-foreground/70 transition-colors duration-300 ease-pulse outline-none focus-visible:ring-4 focus-visible:ring-ring/15",
        rail ? "size-10 border bg-background/70 shadow-pulse-soft backdrop-blur-xl" : "size-11",
        // The icon, not its tap area, lines up with the page's edge.
        place === "header-start" && "-ml-2.5",
        disabled ? "cursor-default opacity-40" : "hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon aria-hidden className="size-[18px]" />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute z-10 flex items-center gap-2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background opacity-0 shadow-pulse-soft transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none",
          rail && "top-1/2 left-full ml-3 -translate-y-1/2",
          place === "header-start" && "top-full left-0 mt-1",
          place === "header-end" && "top-full right-0 mt-1",
        )}
      >
        {disabled && disabledTip ? (
          disabledTip
        ) : (
          <>
            {label}
            <kbd className="font-sans text-background/60">{shortcutLabel(shortcut, mac)}</kbd>
          </>
        )}
      </span>
    </button>
  );
}
