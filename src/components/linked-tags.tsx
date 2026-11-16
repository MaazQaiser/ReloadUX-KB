import { ArrowUpRight } from "lucide-react";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { Badge } from "@/components/ui/badge";
import { asLinkKind } from "@/lib/link-kind";
import type { LinkedTag } from "@/lib/tag-links";

/**
 * A project's tags. One the record has a link for opens that work in a new
 * tab ("UX/UI design" the Figma file, "web app" the live product), and shows
 * it plainly: ink text and the ↗ arrow, the usual mark for "opens elsewhere".
 * Its hover card and screen-reader name say where it goes. Tags without a link
 * stay quiet, muted and arrowless, so the two never look alike.
 */
export function LinkedTags({ tags, variant = "outline", label }: { tags: readonly LinkedTag[]; variant?: "outline" | "secondary"; label?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {tags.map((tag) => (
        <li key={tag.label}>
          {tag.link ? (
            // The invisible ::after grows the tap area to 32px tall without moving anything.
            <LinkPreviewCard url={tag.link.url} title={tag.link.label} kind={asLinkKind(tag.link.kind)} preview={tag.link.preview}>
            <Badge asChild variant={variant} className="relative overflow-visible text-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-1">
              <a
                href={tag.link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${tag.label}, ${tag.link.kind}: ${tag.link.label}, opens in a new tab`}
              >
                {tag.label}
                <ArrowUpRight
                  aria-hidden
                  data-icon="inline-end"
                  className="transition-transform duration-300 ease-pulse group-hover/badge:translate-x-px group-hover/badge:-translate-y-px motion-reduce:transition-none"
                />
              </a>
            </Badge>
            </LinkPreviewCard>
          ) : (
            <Badge variant={variant}>{tag.label}</Badge>
          )}
        </li>
      ))}
    </ul>
  );
}
