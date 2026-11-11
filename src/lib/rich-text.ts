/**
 * The small formatting an answer's text may use (docs/voice/answer-persona.md §2):
 * sections split by blank lines, lines starting "• " or "- " as bullets, and
 * **bold**. Everything else is literal text, so model output or a record can
 * never inject markup; the screen renders the result as plain React text.
 */

export interface Span {
  text: string;
  bold: boolean;
}

/** One line of a paragraph, or one bullet. */
export type RichLine = Span[];

export type RichPart = { kind: "paragraph"; lines: RichLine[] } | { kind: "list"; items: RichLine[] };

/** A run of lines between blank lines: a heading line and its bullets stay together. */
export type RichSection = RichPart[];

const BULLET = /^\s*(?:•|-)\s+/;
const BOLD = /\*\*(.+?)\*\*/g;

/** A line's text with its **bold** runs; an unmatched "**" stays as typed. */
export function parseSpans(line: string): Span[] {
  const spans: Span[] = [];
  let last = 0;
  for (const match of line.matchAll(BOLD)) {
    const start = match.index;
    if (start > last) spans.push({ text: line.slice(last, start), bold: false });
    spans.push({ text: match[1] ?? "", bold: true });
    last = start + match[0].length;
  }
  if (last < line.length) spans.push({ text: line.slice(last), bold: false });
  return spans;
}

export function parseRichText(text: string): RichSection[] {
  const sections: RichSection[] = [];
  for (const chunk of text.trim().split(/\n\s*\n/)) {
    const section: RichSection = [];
    for (const raw of chunk.split("\n")) {
      const line = raw.trimEnd();
      if (line.trim() === "") continue;
      const bullet = BULLET.test(line);
      const spans = parseSpans(bullet ? line.replace(BULLET, "") : line);
      const previous = section.at(-1);
      if (bullet) {
        if (previous?.kind === "list") previous.items.push(spans);
        else section.push({ kind: "list", items: [spans] });
      } else if (previous?.kind === "paragraph") previous.lines.push(spans);
      else section.push({ kind: "paragraph", lines: [spans] });
    }
    if (section.length > 0) sections.push(section);
  }
  return sections;
}

/** The text as it reads without formatting, for the clipboard: bold marks gone, bullets kept as "• ". */
export function toPlainText(text: string): string {
  return parseRichText(text)
    .map((section) =>
      section
        .flatMap((part) =>
          part.kind === "paragraph"
            ? part.lines.map((line) => line.map((span) => span.text).join(""))
            : part.items.map((item) => `• ${item.map((span) => span.text).join("")}`),
        )
        .join("\n"),
    )
    .join("\n\n");
}
