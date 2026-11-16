/**
 * The Ask screen's keyboard shortcuts, the ones people know from ChatGPT,
 * Claude and Gemini: ⌘/Ctrl+Shift+O for a new chat, ⌘/Ctrl+K for past chats.
 * Ctrl+N is never used: browsers keep it for a new window.
 */

export type ChatShortcut = "new" | "history";

interface KeyPress {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** Which shortcut a key press is, if any. ⌘ on a Mac, Ctrl elsewhere; both are accepted, so either keyboard works. */
export function chatShortcut(press: KeyPress): ChatShortcut | null {
  const command = press.metaKey || press.ctrlKey;
  if (!command || press.altKey) return null;
  const key = press.key.toLowerCase();
  if (key === "o" && press.shiftKey) return "new";
  if (key === "k" && !press.shiftKey) return "history";
  return null;
}

/** How a shortcut is written for this keyboard, as the tooltips show it. */
export function shortcutLabel(shortcut: ChatShortcut, mac: boolean): string {
  if (shortcut === "new") return mac ? "⇧⌘O" : "Ctrl+Shift+O";
  return mac ? "⌘K" : "Ctrl+K";
}

/** The same shortcut for screen readers (aria-keyshortcuts), both keyboards listed. */
export function shortcutAria(shortcut: ChatShortcut): string {
  return shortcut === "new" ? "Meta+Shift+O Control+Shift+O" : "Meta+K Control+K";
}
