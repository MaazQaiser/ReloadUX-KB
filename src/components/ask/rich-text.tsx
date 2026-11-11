import { Fragment } from "react";
import { parseRichText, type RichLine } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

function Line({ line }: { line: RichLine }) {
  return line.map((span, index) =>
    span.bold ? (
      <strong key={index} className="font-semibold text-foreground">
        {span.text}
      </strong>
    ) : (
      <Fragment key={index}>{span.text}</Fragment>
    ),
  );
}

/**
 * An answer's text as a rich brief (docs/voice/answer-persona.md §2): sections
 * 12px apart, a heading line tight above its bullets, bold for the labels and
 * names. Only text nodes are rendered, never HTML.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 text-base leading-relaxed break-words text-foreground/90", className)}>
      {parseRichText(text).map((section, sectionIndex) => (
        <div key={sectionIndex} className="flex flex-col gap-1.5">
          {section.map((part, partIndex) =>
            part.kind === "paragraph" ? (
              <p key={partIndex}>
                {part.lines.map((line, lineIndex) => (
                  <Fragment key={lineIndex}>
                    {lineIndex > 0 && <br />}
                    <Line line={line} />
                  </Fragment>
                ))}
              </p>
            ) : (
              <ul key={partIndex} className="flex flex-col gap-1">
                {part.items.map((item, itemIndex) => (
                  <li key={itemIndex} className="flex gap-2.5">
                    {/* Pulse's bullet: a small ink dot on the first line's middle. */}
                    <span aria-hidden className="mt-[0.7em] size-1 shrink-0 rounded-full bg-foreground/45" />
                    <span className="min-w-0">
                      <Line line={item} />
                    </span>
                  </li>
                ))}
              </ul>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
