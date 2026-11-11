/**
 * Recent chats in the groups people expect from a chat app (Today,
 * Yesterday, Previous 7 days, Earlier), each with a short time label.
 * Times are the viewer's own, so it's worked out in the browser.
 */

export interface DatedChat {
  id: string;
  title: string;
  /** When it was last asked in (ISO). */
  lastTurnAt: string;
}

export type ChatGroupLabel = "Today" | "Yesterday" | "Previous 7 days" | "Earlier";

const DAY_MS = 24 * 60 * 60 * 1000;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

function groupOf(at: Date, now: Date): ChatGroupLabel {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "Previous 7 days";
  return "Earlier";
}

/** Newest first, as the list arrives, split into groups that keep that order. */
export function groupChats<T extends DatedChat>(chats: readonly T[], now = new Date()): { label: ChatGroupLabel; chats: T[] }[] {
  const groups: { label: ChatGroupLabel; chats: T[] }[] = [];
  for (const chat of chats) {
    const label = groupOf(new Date(chat.lastTurnAt), now);
    const last = groups.at(-1);
    if (last?.label === label) last.chats.push(chat);
    else groups.push({ label, chats: [chat] });
  }
  return groups;
}

const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const dayMonthYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** "2:14 pm" today and yesterday, "Mon" this week, "3 Nov" this year, "3 Nov 2025" before. */
export function chatTime(lastTurnAt: string, now = new Date()): string {
  const at = new Date(lastTurnAt);
  const group = groupOf(at, now);
  if (group === "Today" || group === "Yesterday") return time.format(at);
  if (group === "Previous 7 days") return weekday.format(at);
  return (at.getFullYear() === now.getFullYear() ? dayMonth : dayMonthYear).format(at);
}
