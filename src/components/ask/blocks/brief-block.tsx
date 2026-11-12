import { metricValue, splitTestimonial } from "@/lib/story";
import type { BlockOf } from "@/schemas/answer-blocks";
import { cn } from "@/lib/utils";
import { RECORD_HEADING, RECORD_LABEL } from "@/components/record-type";
import { NDA_PILL, RECORD_CALLOUT, TYPE } from "../pulse-classes";
import { Rows } from "./parts";

/**
 * One project at a glance: what it is, for whom, when, and how it went.
 * The client-safe version is labelled as such, so nobody pastes the
 * internal text into a proposal by mistake.
 */
export function BriefBlock({ block }: { block: BlockOf<"brief"> }) {
  const testimonial = block.testimonial ? splitTestimonial(block.testimonial) : null;
  const resultsId = `${block.slug}-results`;
  return (
    // The chat's scale (TYPE): the project's name leads at 24, the summary reads at body size,
    // and facts and results sit below at 14 and 20, so the record never shouts over the answer.
    <section aria-label={block.client_safe ? `${block.name}, client-safe summary` : `${block.name} overview`} className="flex flex-col gap-6">
      {/* The record's header in small: violet small caps, the serif name, the client below. */}
      <div className="flex flex-col">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <p className={cn(RECORD_LABEL, "capitalize")}>{block.meta.join(" · ")}</p>
          {block.nda && !block.client_safe && <span className={NDA_PILL}>NDA</span>}
        </div>
        <h3 className={cn(TYPE.title, "break-words")}>{block.name}</h3>
        {block.client && <p className={cn(TYPE.small, "mt-1 text-foreground/70")}>{block.client}</p>}
      </div>

      {block.client_safe ? (
        // The project page's client-safe callout, the one piece meant to be lifted out and reused.
        <div className={cn(RECORD_CALLOUT, "flex flex-col gap-2 px-5 py-4")}>
          <p className={RECORD_LABEL}>Client-safe summary</p>
          <p className={cn(TYPE.small, "text-foreground/70")}>Use this text in proposals, especially for NDA projects.</p>
          <p className={cn(TYPE.body, "text-foreground")}>{block.summary}</p>
        </div>
      ) : (
        <p className={cn(TYPE.body, "text-foreground/90")}>{block.summary}</p>
      )}

      {block.facts.length > 0 && <Rows rows={block.facts.map((fact) => ({ label: fact.label, value: fact.value }))} />}

      {block.metrics.length > 0 && (
        // A section of its own inside the brief: 48px above it (24 here plus the brief's gap), 16 to its stats.
        <div className="mt-6 flex flex-col gap-4">
          <h4 id={resultsId} className={RECORD_HEADING}>
            Results
          </h4>
          {/* The project page's stat row: serif numerals between rules, the first in violet. The 1px gap over a
              rule-coloured background draws the dividers; cells grow to fill each row, so a wrapped row never
              leaves an empty grey cell. */}
          <ul className="flex flex-wrap gap-px border-y border-pulse-rule bg-pulse-rule" aria-labelledby={resultsId}>
            {block.metrics.map((metric, index) => (
              <li key={metric.label} className="flex min-w-0 flex-1 basis-32 flex-col gap-1 bg-background px-4 py-3">
                <span className={cn(TYPE.stat, index === 0 && "text-pulse-accent")}>{metricValue(metric.value)}</span>
                <span className={cn(TYPE.small, "text-foreground/70")}>{metric.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* The words first, then who said them on a line of their own, so it reads as a real person's quote. */}
      {testimonial && (
        <figure className="flex flex-col gap-1.5 border-l-[3px] border-pulse-rule pl-4">
          <blockquote className={cn(TYPE.body, "font-heading text-foreground/90 italic")}>“{testimonial.quote}”</blockquote>
          {testimonial.by && <figcaption className={cn(TYPE.small, "text-foreground/70")}>{testimonial.by}</figcaption>}
        </figure>
      )}
    </section>
  );
}
