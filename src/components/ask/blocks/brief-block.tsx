import { metricValue, splitTestimonial } from "@/lib/story";
import type { BlockOf } from "@/schemas/answer-blocks";
import { cn } from "@/lib/utils";
import { RECORD_CALLOUT, RECORD_EYEBROW } from "../pulse-classes";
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
    <section aria-label={block.client_safe ? `${block.name}, client-safe summary` : `${block.name} overview`} className="flex flex-col gap-5">
      {/* The record's header in small: violet small caps, the serif name, the client below. */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className={RECORD_EYEBROW}>{block.meta.join(" · ")}</p>
          {block.nda && !block.client_safe && (
            <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-foreground/70 uppercase">NDA</span>
          )}
        </div>
        <h3 className="font-heading text-[22px] leading-[1.15] font-bold tracking-[-0.02em] break-words">{block.name}</h3>
        {block.client && <p className="text-sm text-pulse-secondary">{block.client}</p>}
      </div>

      {block.client_safe ? (
        // The project page's client-safe callout, the one piece meant to be lifted out and reused.
        <div className={cn(RECORD_CALLOUT, "flex flex-col gap-2.5 px-6 py-5")}>
          <p className={cn(RECORD_EYEBROW, "tracking-[0.12em]")}>Client-safe summary</p>
          <p className="text-[13px] leading-[1.6] text-pulse-secondary">Use this text in proposals, especially for NDA projects.</p>
          <p className="text-[15px] leading-[1.65] text-foreground">{block.summary}</p>
        </div>
      ) : (
        <p className="text-[15px] leading-relaxed">{block.summary}</p>
      )}

      {block.facts.length > 0 && <Rows rows={block.facts.map((fact) => ({ label: fact.label, value: fact.value }))} />}

      {block.metrics.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 id={resultsId} className={RECORD_EYEBROW}>
            Results
          </h4>
          {/* The project page's stat row: serif numerals between rules, the first in violet. The 1px gap over a
              rule-coloured background draws the dividers; cells grow to fill each row, so a wrapped row never
              leaves an empty grey cell. */}
          <ul className="flex flex-wrap gap-px border-y border-pulse-rule bg-pulse-rule" aria-labelledby={resultsId}>
            {block.metrics.map((metric, index) => (
              <li key={metric.label} className="flex min-w-0 flex-1 basis-36 flex-col gap-2 bg-background px-3 pt-4 pb-3.5">
                <span className={cn("font-heading text-[34px] leading-none font-bold tracking-[-0.02em] tabular-nums", index === 0 && "text-pulse-accent")}>
                  {metricValue(metric.value)}
                </span>
                <span className="text-[11.5px] leading-snug text-pulse-secondary">{metric.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* The words first, then who said them on a line of their own, so it reads as a real person's quote. */}
      {testimonial && (
        <figure className="flex flex-col gap-1.5 border-l-[3px] border-pulse-rule pl-4">
          <blockquote className="font-heading text-[17px] leading-relaxed text-foreground/85 italic">“{testimonial.quote}”</blockquote>
          {testimonial.by && <figcaption className="text-[13px] text-pulse-tertiary">{testimonial.by}</figcaption>}
        </figure>
      )}
    </section>
  );
}
