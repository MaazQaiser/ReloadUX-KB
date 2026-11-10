import Image from "next/image";
import Link from "next/link";
import { ViewImageButton, type ViewerImage } from "@/components/image-viewer/image-viewer";
import type { BlockOf } from "@/schemas/answer-blocks";
import { SUGGESTION } from "../pulse-classes";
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
                className="relative block aspect-[16/10] overflow-hidden rounded-2xl border bg-muted shadow-pulse-soft outline-none transition-shadow duration-300 hover:shadow-pulse-soft-lg focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:transition-none"
              >
                {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
                <Image src={screen.url} alt={alt} fill sizes="(min-width: 768px) 260px, (min-width: 640px) 50vw, 100vw" unoptimized className="object-cover object-top" />
                {screen.nda && (
                  <span
                    aria-hidden
                    className="absolute top-2 right-2 rounded-full border bg-background/90 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-foreground/80 uppercase backdrop-blur"
                  >
                    NDA
                  </span>
                )}
              </ViewImageButton>
              {screen.caption && <p className="text-sm leading-snug text-foreground/80">{screen.caption}</p>}
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foreground/60">
                <button type="button" aria-haspopup="dialog" onClick={() => onOpenProject(screen.slug)} className={`${SUGGESTION} text-xs`}>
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
                    <a
                      href={screen.figma_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-border underline-offset-4 transition-colors duration-300 hover:text-foreground"
                    >
                      Figma frame<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      {(more > 0 || block.see_all) && (
        <p className="text-sm text-foreground/60">
          {more > 0 && `${block.items.length} of ${block.total} shown. `}
          {block.see_all && (
            <Link href={block.see_all.href} className={`${SUGGESTION} text-sm`}>
              {block.see_all.label}
            </Link>
          )}
        </p>
      )}
    </BlockSection>
  );
}
