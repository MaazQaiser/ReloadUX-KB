import type { RecentChat } from "@/app/(app)/chat-actions";
import type { RowMode } from "../recent-chat-row";
import type { RecentChatsLoad } from "../recent-chats";

/** Every state of the Recent chats panel, as data, for the chat states page. */

export interface RecentChatsExample {
  id: string;
  title: string;
  note: string;
  load: RecentChatsLoad;
  modes?: Record<string, RowMode>;
  currentChatId?: string;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function chats(now: number): RecentChat[] {
  const at = (ms: number) => new Date(now - ms).toISOString();
  return [
    { id: "6a1f0c2a1b2c3d4e5f600001", title: "Have we built any education platforms?", lastTurnAt: at(0.2 * HOUR) },
    { id: "6a1f0c2a1b2c3d4e5f600002", title: "Show me onboarding screens from healthcare apps", lastTurnAt: at(DAY) },
    { id: "6a1f0c2a1b2c3d4e5f600003", title: "Which projects did Sara Malik lead?", lastTurnAt: at(3 * DAY) },
    { id: "6a1f0c2a1b2c3d4e5f600004", title: "Client-safe text for Fluentry, for the Harbourline proposal", lastTurnAt: at(20 * DAY) },
  ];
}

export function recentChatsExamples(now: number): RecentChatsExample[] {
  const ready = (more = false): RecentChatsLoad => ({ state: "ready", chats: chats(now), more, now, loadingMore: false });
  const [first, second] = chats(now);
  return [
    {
      id: "recent-list",
      title: "Chats",
      note: "Newest first in Today, Yesterday, Previous 7 days and Earlier; the open chat is marked; ⋯ renames or deletes.",
      load: ready(true),
      currentChatId: first?.id,
    },
    { id: "recent-loading", title: "Loading", note: "Loaded fresh each time the panel opens, with Pulse dots, never a skeleton.", load: { state: "loading" } },
    { id: "recent-empty", title: "No chats yet", note: "Before the first question.", load: { state: "ready", chats: [], more: false, now, loadingMore: false } },
    { id: "recent-error", title: "Couldn't load", note: "Plain words, nothing lost, and Try again.", load: { state: "error", message: "Your chats couldn't load. Nothing was lost." } },
    { id: "recent-rename", title: "Renaming", note: "In place: Enter saves, Esc cancels and leaves the panel open.", load: ready(), modes: first ? { [first.id]: "renaming" } : {} },
    { id: "recent-delete", title: "Delete, asked first", note: "In the row, with focus on Cancel; deleting the open chat starts a new one.", load: ready(), modes: second ? { [second.id]: "confirming" } : {} },
  ];
}
