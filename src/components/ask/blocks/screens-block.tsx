import Image from "next/image";
import Link from "next/link";
import { ViewImageButton, type ViewerImage } from "@/components/image-viewer/image-viewer";
import type { BlockOf } from "@/schemas/answer-blocks";
import { cn } from "@/lib/utils";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { framePreview } from "@/lib/link-preview";
import { NDA_PILL, SUGGESTION, TYPE } from "../pulse-classes";
import { BlockSection } from "./parts";

/**
 * Screens across projects, for "show me onboarding screens from healthcare
 * apps": each opens in the image viewer, where the arrows step through the
 * rest, names its project (which opens the panel), and links its Figma frame when
 * one is recorded. NDA screens are marked, since they mustn't reach a deck.
 */
export function ScreensBlock({ block, onOpenProject }: { block: BlockOf<"screens">; onOpenProject: (slug: string) => void }) {
  const more = block.total - block.items.length;
  const images: ViewerImage[] = block.items.map((item) => ({
    url: item.url,
    caption: item.caption,
    project: { slug: item.slug, name: item.name },
    flow: item.flow,
    figmaLink: item.figma_link,
    nda: item.nda,
  }));
  return (
    <BlockSection label="Screens">
      <ul className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
        {block.items.map((screen, index) => {
          const alt = screen.caption ?? `${screen.name} screen`;
          return (
            <li key={screen.url} className="flex min-w-0 flex-col gap-2">
              <ViewImageButton
                images={images}
                index={index}
                label={`View ${alt}${screen.nda ? " (under NDA)" : ""}`}
                className="relative block aspect-[16/10] overflow-hidden border border-pulse-rule bg-muted outline-none transition-shadow duration-300 hover:shadow-pulse-soft-lg focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:transition-none"
              >
                {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
                <Image src={screen.url} alt={alt} fill sizes="(min-width: 768px) 260px, (min-width: 640px) 50vw, 100vw" unoptimized className="object-cover object-top" />
                {screen.nda && (
                  <span
                    aria-hidden
                    className={cn(NDA_PILL, "absolute top-2 right-2 bg-background/90 text-foreground/80 backdrop-blur")}
                  >
                    NDA
                  </span>
                )}
              </ViewImageButton>
              {screen.caption && <p className={cn(TYPE.small, "text-foreground/90")}>{screen.caption}</p>}
              <p className={cn(TYPE.caption, "flex flex-wrap items-center gap-x-2 gap-y-1 text-foreground/70")}>
                <button type="button" aria-haspopup="dialog" onClick={() => onOpenProject(screen.slug)} className={cn(SUGGESTION, TYPE.caption)}>
                  {screen.name}
                </button>
                {screen.flow && (
                  <>
                    <span aria-hidden>·</span>
                    <span>{screen.flow}</span>
                  </>
                )}
                {screen.figma_link && (
                  <>
                    <span aria-hidden>·</span>
                    <LinkPreviewCard url={screen.figma_link} title={screen.caption ?? "Figma frame"} kind="Figma" preview={framePreview(screen.figma_link, screen)} project={screen.name}>
                      <a
                        href={screen.figma_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-border underline-offset-4 transition-colors duration-300 hover:text-foreground"
                      >
                        Figma frame<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </LinkPreviewCard>
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      {(more > 0 || block.see_all) && (
        <p className={cn(TYPE.small, "text-foreground/70")}>
          {more > 0 && `${block.items.length} of ${block.total} shown. `}
          {block.see_all && (
            <Link href={block.see_all.href} className={SUGGESTION}>
              {block.see_all.label}
            </Link>
          )}
        </p>
      )}
    </BlockSection>
  );
}
