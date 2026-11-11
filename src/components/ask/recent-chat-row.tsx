"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { deleteChatAction, renameChatAction, type RecentChat } from "@/app/(app)/chat-actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { chatTime } from "@/lib/chat-groups";
import { cn } from "@/lib/utils";

// Renaming and asking to delete happen in place, in the same ruled row, on the faint violet fill.
const FAINT_BLOCK = "flex flex-col border-b border-pulse-rule bg-pulse-accent-faint px-3 py-3";

export type RowMode = "idle" | "renaming" | "confirming";

interface RowProps {
  chat: RecentChat;
  now: number;
  current: boolean;
  mode: RowMode;
  onMode: (mode: RowMode) => void;
  onOpen: () => void;
  onRenamed: (title: string) => void;
  onDeleted: () => void;
  /** Off on the chat states page, where a row in each state mustn't pull focus as the page loads. */
  autoFocus?: boolean;
}

/**
 * One saved chat in Recent chats: opens it, and its ⋯ menu renames it in
 * place or deletes it after asking, in the row itself, so the list never
 * jumps under a dialog.
 */
export function RecentChatRow({ chat, now, current, mode, onMode, onOpen, onRenamed, onDeleted, autoFocus = true }: RowProps) {
  const [title, setTitle] = useState(chat.title);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // The field or the safe choice takes focus, so keyboard users land where the next step is.
  useEffect(() => {
    if (!autoFocus) return;
    if (mode === "renaming") inputRef.current?.select();
    if (mode === "confirming") cancelRef.current?.focus();
  }, [mode, autoFocus]);

  async function rename() {
    if (title.trim() === chat.title) return onMode("idle");
    setSaving(true);
    const result = await renameChatAction({ id: chat.id, title });
    setSaving(false);
    if (!result.ok) return setError(result.message);
    setError(null);
    onRenamed(result.title ?? title.trim());
    onMode("idle");
  }

  async function remove() {
    setSaving(true);
    const result = await deleteChatAction({ id: chat.id });
    setSaving(false);
    if (!result.ok) return setError(result.message);
    onDeleted();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void rename();
    }
    if (event.key === "Escape") {
      // Esc leaves the field, not the panel.
      event.stopPropagation();
      setTitle(chat.title);
      setError(null);
      onMode("idle");
    }
  }

  if (mode === "renaming") {
    const id = `chat-title-${chat.id}`;
    return (
      <li className={cn(FAINT_BLOCK, "gap-1")}>
        <Label htmlFor={id} className="sr-only">
          Chat name
        </Label>
        <Input
          ref={inputRef}
          id={id}
          value={title}
          maxLength={120}
          disabled={saving}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {error ? (
          <p id={`${id}-error`} className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-xs text-foreground/50">Enter to save, Esc to cancel.</p>
        )}
      </li>
    );
  }

  if (mode === "confirming") {
    return (
      <li className={cn(FAINT_BLOCK, "gap-2")} role="group" aria-label={`Delete ${chat.title}?`}>
        <p className="text-sm">
          Delete this chat? <span className="text-foreground/60">It&apos;s removed from your list.</span>
        </p>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="destructive" onClick={() => void remove()} disabled={saving}>
            Delete
          </Button>
          <Button ref={cancelRef} type="button" size="sm" variant="ghost" onClick={() => onMode("idle")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li
      className={cn(
        "group/row relative flex items-center gap-1 border-b border-pulse-rule transition-colors duration-300 hover:bg-muted",
        // The open chat is marked like the completeness callout: a violet edge on a faint violet fill.
        current && "bg-pulse-accent-faint before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-(--pulse-border-accent) hover:bg-pulse-accent-faint",
      )}
    >
      <Link
        href={`/?chat=${chat.id}`}
        onClick={onOpen}
        aria-current={current ? "page" : undefined}
        title={chat.title}
        className="flex min-w-0 flex-1 flex-col gap-1 px-3 py-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/15 focus-visible:ring-inset"
      >
        <span className="truncate text-sm">{chat.title}</span>
        <span className="text-xs text-pulse-tertiary tabular-nums">{chatTime(chat.lastTurnAt, new Date(now))}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`More for ${chat.title}`} className="mr-1 shrink-0">
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onMode("renaming")}>
            <Pencil aria-hidden />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => onMode("confirming")}>
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
