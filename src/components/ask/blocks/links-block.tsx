"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import type { BlockOf } from "@/schemas/answer-blocks";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { asLinkKind } from "@/lib/link-kind";
import type { PreviewedLink } from "@/schemas/common";
import { useCopy } from "../use-copy";
import { BlockSection } from "./parts";

function LinkPill({ link, group, project }: { link: PreviewedLink; group: string; project: string }) {
  const { state, copy } = useCopy();
  return (
    <li className="flex items-center rounded-full border text-sm transition-colors duration-300 hover:bg-muted">
      <LinkPreviewCard url={link.url} title={link.label} kind={asLinkKind(group)} preview={link.preview} project={project}>
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-l-full py-1.5 pr-2 pl-3.5 text-foreground/80 outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15"
      >
        {link.label}
        <ExternalLink aria-hidden className="size-3 text-foreground/50" />
        <span className="sr-only">({group}, opens in a new tab)</span>
      </a>
      </LinkPreviewCard>
      <button
        type="button"
        onClick={() => void copy(link.url)}
        aria-label={`Copy the ${group} link “${link.label}”`}
        className="inline-flex size-8 items-center justify-center rounded-r-full border-l text-foreground/50 outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15"
      >
        {state === "copied" ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Link copied." : state === "failed" ? "Couldn't copy; select the link instead." : ""}
      </span>
    </li>
  );
}

/** The project's links, grouped as the record keeps them, each with a one-tap copy for sharing. */
export function LinksBlock({ block }: { block: BlockOf<"links"> }) {
  return (
    <BlockSection label="Links">
      <div className="flex flex-col gap-3">
        {block.groups.map(({ group, links }) => (
          <div key={group} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-4">
            <p className="w-24 shrink-0 pt-1.5 text-sm text-foreground/70">{group}</p>
            <ul className="flex flex-wrap gap-2" aria-label={`${group} links`}>
              {links.map((link) => (
                <LinkPill key={link.url} link={link} group={group} project={block.name} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </BlockSection>
  );
}
