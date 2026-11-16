"use client";

import { useEffect, useRef } from "react";
import type { PanelSection } from "@/lib/panel-sections";

/**
 * The drawer's jump bar: one link per section, the one being read in ink with
 * an ink bar under it. Links, not tabs: every section stays on one scroll, so
 * nothing is hidden behind a tab (NN/g, Baymard). A long row scrolls sideways
 * with faded edges and keeps the current link in view.
 */
export function SectionNav({ sections, active, onJump }: { sections: readonly PanelSection[]; active?: string; onJump: (id: string) => void }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <nav aria-label="Project sections" className="border-b border-pulse-rule">
      <ul
        ref={list}
        // The fade sits in the side padding, so it only shows on links scrolled under it.
        className="flex gap-6 overflow-x-auto px-6 [scrollbar-width:none] mask-[linear-gradient(to_right,transparent,#000_1.5rem,#000_calc(100%-1.5rem),transparent)] sm:px-8 sm:mask-[linear-gradient(to_right,transparent,#000_2rem,#000_calc(100%-2rem),transparent)]"
      >
        {sections.map((section) => (
          <li key={section.id} className="shrink-0">
            <a
              href={`#${section.id}`}
              aria-current={section.id === active ? "true" : undefined}
              onClick={(event) => {
                event.preventDefault();
                onJump(section.id);
              }}
              className="relative inline-flex h-11 items-center text-sm whitespace-nowrap text-foreground/60 transition-colors duration-300 outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-foreground after:transition-transform after:duration-300 after:ease-pulse hover:text-foreground focus-visible:text-foreground focus-visible:underline focus-visible:underline-offset-4 aria-[current=true]:text-foreground aria-[current=true]:after:scale-x-100 motion-reduce:after:transition-none"
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
