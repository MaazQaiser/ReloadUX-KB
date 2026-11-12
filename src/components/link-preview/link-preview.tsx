"use client";

import type { ReactNode } from "react";
import { HoverCard } from "radix-ui";
import { ArrowUpRight } from "lucide-react";
import { linkHost } from "@/lib/link-preview";
import type { LinkKind } from "@/lib/link-kind";
import { cn } from "@/lib/utils";
import type { LinkPreview } from "@/schemas/common";
import { KIND_ICON, PreviewVisual } from "./preview-visual";

/**
 * A link that shows where it goes before you go: hover (or tab to it) and,
 * after a short pause, a card rises with a rendered thumbnail of the place, its
 * kind and host, its title and a line about it. Wikipedia's page previews and
 * GitHub's hovercards work this way.
 *
 * - 350ms before it opens, so it doesn't flash as the pointer passes; 150ms
 *   grace on leaving, so the pointer can move onto the card.
 * - Opens on keyboard focus too; Esc dismisses it (WCAG 1.4.13).
 * - Touch has no hover, so a tap simply follows the link (Radix skips touch).
 * - The card only previews, with nothing to tab into: the link stays the one
 *   action, and its own name already says where it goes. Clicking the
 *   thumbnail opens the link as well.
 */

interface LinkPreviewProps {
  /** The link itself (an <a>, or a Badge rendering one). */
  children: ReactNode;
  url: string;
  title: string;
  kind: LinkKind;
  /** Built from the record (lib/link-preview); without it the card shows the kind and host. */
  preview?: LinkPreview;
  /** The project, for a case study's header. */
  project?: string;
}

/** The card itself: a square, ruled record card with the soft shadow. */
export const PREVIEW_CARD = "w-80 overflow-hidden border border-pulse-rule bg-card text-foreground shadow-pulse-soft-lg";

/** What the card shows, also drawn on its own by the chat states page. */
export function LinkPreviewBody({ url, title, kind, preview, project }: Omit<LinkPreviewProps, "children">) {
  const shown = preview ?? { host: linkHost(url), screens: [] };
  const Icon = KIND_ICON[kind];
  return (
    <>
      <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={-1} className="block">
        <PreviewVisual preview={shown} kind={kind} title={title} project={project} />
      </a>
      <div className="flex flex-col gap-1.5 p-4">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/70">
          <Icon aria-hidden className="size-3.5 shrink-0" />
          <span className="shrink-0 font-bold text-foreground/80">{kind}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{shown.host}</span>
        </p>
        <p className="text-sm leading-snug font-bold">{title}</p>
        {shown.note && <p className="line-clamp-2 text-[13px] leading-snug text-foreground/70">{shown.note}</p>}
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-foreground/60">
          Opens in a new tab
          <ArrowUpRight aria-hidden className="size-3" />
        </p>
      </div>
    </>
  );
}

export function LinkPreviewCard({ children, ...card }: LinkPreviewProps) {
  return (
    <HoverCard.Root openDelay={350} closeDelay={150}>
      <HoverCard.Trigger asChild>{children}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          side="top"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          // A preview of what the link's name already says, so screen readers don't hear it twice.
          aria-hidden
          data-link-preview={card.kind}
          className={cn(
            PREVIEW_CARD,
            "z-[60] outline-none data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 duration-200 ease-pulse motion-reduce:animate-none",
          )}
        >
          <LinkPreviewBody {...card} />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
