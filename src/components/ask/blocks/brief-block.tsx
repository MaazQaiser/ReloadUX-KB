import type { BlockOf } from "@/schemas/answer-blocks";
import { EYEBROW } from "../pulse-classes";
import { Rows } from "./parts";

/**
 * One project at a glance: what it is, for whom, when, and how it went.
 * The client-safe version is labelled as such, so nobody pastes the
 * internal text into a proposal by mistake.
 */
export function BriefBlock({ block }: { block: BlockOf<"brief"> }) {
  return (
    <section aria-label={block.client_safe ? `${block.name}, client-safe summary` : `${block.name} overview`} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className={EYEBROW}>{block.meta.join(" · ")}</p>
          {block.nda && !block.client_safe && (
            <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-foreground/70 uppercase">NDA</span>
          )}
          {block.client_safe && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-foreground/80 uppercase">
              Client-safe
            </span>
          )}
        </div>
        <h3 className="text-lg leading-snug font-medium">
          {block.name}
          {block.client && <span className="font-normal text-foreground/60"> · {block.client}</span>}
        </h3>
      </div>

      <p className={block.client_safe ? "rounded-2xl bg-muted px-4 py-3 text-[15px] leading-relaxed" : "text-[15px] leading-relaxed"}>
        {block.summary}
      </p>

      {block.facts.length > 0 && <Rows rows={block.facts.map((fact) => ({ label: fact.label, value: fact.value }))} />}

      {block.metrics.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Results">
          {block.metrics.map((metric) => (
            <li key={metric.label} className="flex flex-col gap-0.5 rounded-2xl bg-muted px-4 py-3">
              <span className="text-xl font-medium tabular-nums">{metric.value}</span>
              <span className="text-sm text-foreground/60">{metric.label}</span>
            </li>
          ))}
        </ul>
      )}

      {block.testimonial && (
        <blockquote className="border-l-[3px] border-pulse-rule pl-4 text-[15px] leading-relaxed text-foreground/80 italic">
          {block.testimonial}
        </blockquote>
      )}
    </section>
  );
}
