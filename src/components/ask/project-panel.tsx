"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getProjectBriefAction } from "@/app/(app)/actions";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { ProjectBrief } from "@/server/services/project-brief";
import { BriefView } from "./panel/brief-view";
import { ResizeHandle } from "./panel/resize-handle";
import { savePanelWidth, usePanelWidth } from "./panel/use-panel-width";
import { ThinkingDots } from "./thinking-dots";

type Load = { state: "loading" } | { state: "ready"; brief: ProjectBrief } | { state: "error"; message: string };

/**
 * The project behind an answer card, in a side panel so the conversation stays
 * put. Details load when a card is opened and are kept for the rest of the visit.
 * It takes about half the screen (56vw, between 30rem and 60rem) and can be
 * resized from its left edge; a chosen width is remembered.
 */
export function ProjectPanel({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const [loads, setLoads] = useState<Record<string, Load>>({});
  const requested = useRef(new Set<string>());
  // The panel opens from a card button, not a Radix trigger, so it has to hand focus back itself.
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!slug || requested.current.has(slug)) return;
    requested.current.add(slug);
    setLoads((current) => ({ ...current, [slug]: { state: "loading" } }));
    getProjectBriefAction(slug)
      .then((result) => {
        setLoads((current) => ({
          ...current,
          [slug]: result.ok ? { state: "ready", brief: result.brief } : { state: "error", message: result.message },
        }));
        // A failed load can be retried by opening the card again.
        if (!result.ok) requested.current.delete(slug);
      })
      .catch(() => {
        requested.current.delete(slug);
        setLoads((current) => ({ ...current, [slug]: { state: "error", message: "The project couldn't be loaded. Try again in a moment." } }));
      });
  }, [slug]);

  const load: Load = (slug && loads[slug]) || { state: "loading" };
  const width = usePanelWidth();
  // A chosen width still leaves room for the chat, whatever the screen (the clamp's last term).
  const style = (width ? { "--panel-w": `${width}px` } : undefined) as CSSProperties | undefined;

  return (
    <Sheet open={slug !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="sm:w-[clamp(30rem,var(--panel-w,min(56vw,60rem)),calc(100vw_-_22.5rem))] sm:max-w-none"
        style={style}
        // Runs just before focus moves into the panel, while the card button still has it.
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus();
        }}
      >
        <ResizeHandle onResize={savePanelWidth} onReset={() => savePanelWidth(null)} />
        {load.state === "ready" ? (
          <BriefView brief={load.brief} />
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>{load.state === "error" ? "Project unavailable" : "Loading project…"}</SheetTitle>
              <SheetDescription>{load.state === "error" ? load.message : "Fetching the record."}</SheetDescription>
            </SheetHeader>
            {/* Pulse waits with a phrase and dots, never a shimmering skeleton. */}
            {load.state === "loading" && (
              <SheetBody>
                <p className="flex items-center gap-2 text-sm text-foreground/80">
                  Opening the record…
                  <ThinkingDots />
                </p>
              </SheetBody>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
