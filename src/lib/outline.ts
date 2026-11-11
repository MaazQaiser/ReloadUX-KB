import { ANSWER_VERDICT } from "@/lib/constants";
import { toPlainText } from "@/lib/rich-text";

/**
 * The conversation outline's words: one entry per question, with a one-line
 * summary of its answer for the preview card. Pure, so the rail stays simple.
 */

/** What the outline needs from a turn. */
export interface OutlineTurn {
  key: string;
  question: string;
  state: "streaming" | "done" | "stopped" | "error";
  verdict: "yes" | "partly" | "no" | null;
  text: string;
}

export interface OutlineEntry {
  key: string;
  question: string;
  summary: string;
}

/** Questions show the outline from this many on; fewer fit on a screen or two. */
export const OUTLINE_MIN_TURNS = 3;

const SUMMARY_MAX = 70;

/** Cut at a word near `max`, with an ellipsis, so a summary never ends mid-word. */
export function clipWords(text: string, max = SUMMARY_MAX): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,.;:·–-]+$/, "")}…`;
}

function summary(turn: OutlineTurn): string {
  if (turn.state === "streaming") return "Answering…";
  if (turn.state === "error") return "Couldn't answer · Try again";
  if (turn.state === "stopped") return "Stopped";
  const word = turn.verdict ? ANSWER_VERDICT.labels[turn.verdict] : null;
  const first = toPlainText(turn.text).split("\n").find((line) => line.trim() !== "") ?? "";
  // An answer that already opens with its verdict ("Yes. Two projects…") isn't given it twice.
  const headline = word && first.startsWith(`${word}.`) ? first.slice(word.length + 1).trim() : first.trim();
  const parts = [word, headline && clipWords(headline)].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Answered";
}

export function outlineEntries(turns: readonly OutlineTurn[]): OutlineEntry[] {
  return turns.map((turn) => ({ key: turn.key, question: turn.question, summary: summary(turn) }));
}

/** Each line's row: 12px apart, packing closer for very long chats so the rail stays within 60% of the screen. */
export function rowHeight(count: number): string {
  return `min(12px, calc(60vh / ${Math.max(1, count)}))`;
}
