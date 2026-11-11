"use client";

import { createContext, use, useCallback, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { cn } from "@/lib/utils";

/** One screenshot the viewer can show, with what's known about it. */
export interface ViewerImage {
  url: string;
  caption?: string;
  project?: { slug: string; name: string };
  flow?: string;
  figmaLink?: string;
  nda?: boolean;
}

interface Viewer {
  /** `from` is the thumbnail that opened it; focus goes back there on close. */
  open: (images: readonly ViewerImage[], index: number, from?: HTMLElement) => void;
}

const ViewerContext = createContext<Viewer | null>(null);

const ROUND = "grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors duration-300 outline-none hover:bg-white/20 focus-visible:ring-4 focus-visible:ring-white/30 motion-reduce:transition-none";

/**
 * Pulse's image lightbox (03-components: Image lightbox): screens open over a
 * dark, blurred backdrop at the size they fit, a click shows them at actual
 * size, and arrows step through the rest of the set. Esc, the close button or
 * the backdrop closes it, and focus goes back to the thumbnail.
 * `onOpenProject` lets the chat open a screen's project in its panel; without
 * it, the project name links to the project page.
 */
export function ImageViewerProvider({ children, onOpenProject }: { children: ReactNode; onOpenProject?: (slug: string) => void }) {
  const [shown, setShown] = useState<{ images: readonly ViewerImage[]; index: number } | null>(null);
  const [actualSize, setActualSize] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const open = useCallback((images: readonly ViewerImage[], index: number, from?: HTMLElement) => {
    openerRef.current = from ?? null;
    setActualSize(false);
    setShown({ images, index });
  }, []);
  const viewer = useMemo(() => ({ open }), [open]);

  const image = shown?.images[shown.index];
  const count = shown?.images.length ?? 0;
  const step = (by: number) => {
    if (!shown || count < 2) return;
    setActualSize(false);
    setShown({ ...shown, index: (shown.index + by + count) % count });
  };
  const close = () => setShown(null);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  }

  const name = image?.caption ?? (image?.project ? `Screen from ${image.project.name}` : "Screen");

  return (
    <ViewerContext value={viewer}>
      {children}
      <Dialog.Root open={Boolean(image)} onOpenChange={(next) => !next && close()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm animate-in fade-in-0 duration-200 motion-reduce:animate-none" />
          <Dialog.Content
            aria-describedby={undefined}
            onKeyDown={onKeyDown}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              closeRef.current?.focus();
            }}
            // Back to the thumbnail that opened it (a mouse click doesn't always focus a button, so it's kept).
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              openerRef.current?.focus({ preventScroll: true });
            }}
            // The content fills the screen, so a click on its empty space is the backdrop click Pulse closes on.
            onClick={(event) => event.target === event.currentTarget && close()}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 overflow-auto p-4 pt-20 outline-none sm:p-8 sm:pt-20"
          >
            {image && (
              <>
                <Dialog.Title className="sr-only">{name}</Dialog.Title>
                {count > 1 && (
                  <p className="fixed top-8 left-6 text-sm text-white/70 tabular-nums" aria-live="polite">
                    {(shown?.index ?? 0) + 1} of {count}
                  </p>
                )}
                <div className="fixed top-6 right-6 flex gap-2">
                  <a href={image.url} target="_blank" rel="noopener noreferrer" className={ROUND} aria-label="Open full size in a new tab" title="Open full size">
                    <ExternalLink aria-hidden className="size-5" />
                  </a>
                  <Dialog.Close ref={closeRef} className={ROUND} aria-label="Close">
                    <X aria-hidden className="size-5" />
                  </Dialog.Close>
                </div>

                <button
                  type="button"
                  onClick={() => setActualSize((current) => !current)}
                  aria-label={actualSize ? "Fit to screen" : "Show at actual size"}
                  className={cn(
                    // Pulse's lightbox content has no rounding: the screen shows as it is, square like every record image.
                    "shrink-0 overflow-hidden outline-none animate-in fade-in-0 zoom-in-95 duration-200 focus-visible:ring-4 focus-visible:ring-white/30 motion-reduce:animate-none",
                    actualSize ? "max-w-none cursor-zoom-out" : "w-full max-w-4xl cursor-zoom-in",
                  )}
                >
                  {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
                  <Image
                    key={image.url}
                    src={image.url}
                    alt={name}
                    width={1440}
                    height={900}
                    unoptimized
                    className={actualSize ? "h-auto w-auto max-w-none" : "h-auto max-h-[calc(100dvh-14rem)] w-full object-contain"}
                  />
                </button>

                <div className="flex w-full max-w-4xl flex-col gap-1.5 text-white">
                  {image.caption && <p className="text-[15px] leading-relaxed text-white/90">{image.caption}</p>}
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
                    {image.project &&
                      (onOpenProject ? (
                        <button
                          type="button"
                          onClick={() => {
                            const slug = image.project?.slug;
                            close();
                            if (slug) onOpenProject(slug);
                          }}
                          className="underline decoration-white/30 underline-offset-4 transition-colors duration-300 hover:text-white"
                        >
                          Open {image.project.name}
                        </button>
                      ) : (
                        <Link href={`/projects/${image.project.slug}`} className="underline decoration-white/30 underline-offset-4 hover:text-white">
                          {image.project.name}
                        </Link>
                      ))}
                    {image.flow && <span>{image.flow}</span>}
                    {image.nda && <span className="rounded-full border border-white/30 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] uppercase">NDA</span>}
                    {image.figmaLink && (
                      <a href={image.figmaLink} target="_blank" rel="noopener noreferrer" className="underline decoration-white/30 underline-offset-4 hover:text-white">
                        Figma frame<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                    {count > 1 && <span className="hidden sm:inline">← → for the others</span>}
                  </p>
                </div>

                {count > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} className={cn(ROUND, "fixed top-1/2 left-4 -translate-y-1/2")} aria-label="Previous screen">
                      <ChevronLeft aria-hidden className="size-5" />
                    </button>
                    <button type="button" onClick={() => step(1)} className={cn(ROUND, "fixed top-1/2 right-4 -translate-y-1/2")} aria-label="Next screen">
                      <ChevronRight aria-hidden className="size-5" />
                    </button>
                  </>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ViewerContext>
  );
}

/**
 * A thumbnail that opens the viewer at `index` of `images`. Outside a viewer
 * (nothing to open it in), it falls back to the full-size image in a new tab.
 */
export function ViewImageButton({
  images,
  index = 0,
  label,
  className,
  children,
}: {
  images: readonly ViewerImage[];
  index?: number;
  /** What a screen reader hears, such as "View Shiftready's cover". */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const viewer = use(ViewerContext);
  const image = images[index];
  if (!viewer || !image) {
    return (
      <a href={image?.url} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} className={cn("cursor-zoom-in", className)}>
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={(event) => viewer.open(images, index, event.currentTarget)}
      aria-label={label}
      aria-haspopup="dialog"
      className={cn("cursor-zoom-in text-left", className)}
    >
      {children}
    </button>
  );
}
