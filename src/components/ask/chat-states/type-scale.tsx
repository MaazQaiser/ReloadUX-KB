import { cn } from "@/lib/utils";
import { RECORD_HEADING, RECORD_LABEL } from "@/components/record-type";
import { EYEBROW, TYPE } from "../pulse-classes";

/**
 * The chat's type scale in one place, drawn with the same classes the chat
 * uses, so the hierarchy can be reviewed at a glance
 * (docs/research/chat-typography-2026.md).
 */
const ROLES = [
  { role: "Title", spec: "Serif bold 24/29", use: "The one project an answer is about", sample: "Admitly", className: TYPE.title },
  { role: "Subtitle", spec: "Serif bold 20/25", use: "Project names on cards", sample: "Shiftready", className: TYPE.subtitle },
  { role: "Stat", spec: "Serif bold 20, tabular", use: "Results numbers, first in violet", sample: "62%", className: cn(TYPE.stat, "text-pulse-accent") },
  {
    role: "Body",
    spec: "Sans 16/26",
    use: "Answer text, summaries, stories, callouts",
    sample: "A university admissions platform where applicants track every step of their application.",
    className: cn(TYPE.body, "text-foreground/90"),
  },
  { role: "Small", spec: "Sans 14/22", use: "Client, fact rows, stat labels, card text, chips", sample: "Northgate University · 24 weeks", className: cn(TYPE.small, "text-foreground/70") },
  { role: "Caption", spec: "Sans 12/16", use: "Meta under screens, badges, hints", sample: "Admitly · Onboarding · Figma frame", className: cn(TYPE.caption, "text-foreground/70") },
  { role: "Section heading", spec: "Serif italic 16/26, violet", use: "Names a section: Results, Screens, What we built", sample: "What we built", className: RECORD_HEADING },
  { role: "Label", spec: "Sans bold 12/16, violet", use: "The line above a name, callout labels", sample: "Education · Delivered · 2025", className: RECORD_LABEL },
] as const;

export function TypeScale() {
  return (
    <section id="type" aria-labelledby="type-title" className="flex scroll-mt-24 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id="type-title" className={EYEBROW}>
          Type scale
        </h2>
        <p className="text-sm text-foreground/60">
          Six sizes, two weights. Every answer reads in one order: the project&apos;s name, the answer, its facts and results, then captions. Sections sit 48px apart, each opened by a violet serif heading. Same sizes on phones.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-pulse-rule border-y border-pulse-rule">
        {ROLES.map((item) => (
          <li key={item.role} className="grid gap-2 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
            <div className="flex flex-col">
              <span className="text-sm font-medium">{item.role}</span>
              <span className="text-xs text-foreground/70">{item.spec}</span>
              <span className="text-xs text-foreground/60">{item.use}</span>
            </div>
            <p className={cn(item.className, "self-center")}>{item.sample}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
