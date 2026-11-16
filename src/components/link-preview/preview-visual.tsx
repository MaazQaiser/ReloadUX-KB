"use client";

import Image from "next/image";
import { useState } from "react";
import { BookOpen, Folder, Frame, Globe, Link2, Play, type LucideIcon } from "lucide-react";
import type { LinkKind } from "@/lib/link-kind";
import { cn } from "@/lib/utils";
import type { LinkPreview } from "@/schemas/common";

/**
 * The hover card's thumbnail, drawn as the place the link opens: a browser
 * window for a live site or prototype, a canvas of frames for Figma, a folder
 * of files for Drive, an article header for a case study. Square and ruled,
 * like every record image. Screens fade in when they've loaded; Pulse never
 * shimmers while it waits.
 */

export const KIND_ICON: Record<LinkKind, LucideIcon> = {
  Figma: Frame,
  Prototype: Play,
  Live: Globe,
  "Case study": BookOpen,
  Drive: Folder,
  Link: Link2,
};

/** A screen that fades in once loaded, over the muted tile. Its parent is positioned; the screen fills it. */
function Shot({ src, className, drift = false }: { src: string; className?: string; drift?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    // Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped.
    <Image
      src={src}
      alt=""
      fill
      sizes="320px"
      unoptimized
      onLoad={() => setLoaded(true)}
      className={cn(
        "size-full object-cover object-top transition-opacity duration-300 motion-reduce:transition-none",
        loaded ? "opacity-100" : "opacity-0",
        drift && "link-preview-drift",
        className,
      )}
    />
  );
}

function BrowserWindow({ preview, kind }: { preview: LinkPreview; kind: LinkKind }) {
  return (
    <div className="absolute inset-0 flex flex-col p-3">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border border-pulse-rule bg-background shadow-pulse-soft">
        {/* The window's bar: three dots and the address. */}
        <div className="flex h-6 shrink-0 items-center gap-1 border-b border-pulse-rule px-2">
          {[0, 1, 2].map((dot) => (
            <span key={dot} aria-hidden className="size-1.5 rounded-full bg-foreground/20" />
          ))}
          <span className="ml-2 min-w-0 flex-1 truncate rounded-full bg-muted px-2 text-[9px] leading-4 text-foreground/60">{preview.host}</span>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden bg-muted">{preview.image && <Shot src={preview.image} drift />}</div>
      </div>
      {kind === "Prototype" && (
        <span className="absolute right-5 bottom-5 inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[10px] font-bold text-background shadow-pulse-soft">
          <Play aria-hidden className="size-2.5 fill-current" />
          Prototype
        </span>
      )}
    </div>
  );
}

// Where the frames sit on the canvas, like a file opened at "zoom to fit".
const FRAMES = ["left-[7%] top-[20%] w-[50%]", "left-[62%] top-[14%] w-[31%]", "left-[62%] top-[56%] w-[31%]"] as const;

function FigmaCanvas({ preview }: { preview: LinkPreview }) {
  return (
    <div className="absolute inset-0 bg-muted">
      {preview.screens.map((screen, index) => (
        <div key={screen.url} className={cn("absolute flex flex-col gap-0.5", FRAMES[index])}>
          <span className={cn("truncate text-[8px] leading-3", index === 0 ? "text-pulse-accent" : "text-foreground/55")}>{screen.name ?? "Frame"}</span>
          {/* The first frame is selected, outlined in violet with its corner handles. */}
          <div className={cn("relative aspect-[16/10] bg-background shadow-pulse-soft", index === 0 && "outline-[1.5px] outline-pulse-accent")}>
            <div className="absolute inset-0 overflow-hidden">
              <Shot src={screen.url} />
            </div>
            {index === 0 &&
              ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((corner) => (
                <span key={corner} aria-hidden className={cn("absolute size-1.5 border border-pulse-accent bg-background", corner)} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function DriveFolder({ preview, title }: { preview: LinkPreview; title: string }) {
  return (
    <div className="absolute inset-0 flex flex-col gap-2 bg-background p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-bold text-foreground/80">
        <Folder aria-hidden className="size-3 text-foreground/60" />
        <span className="truncate">{title}</span>
      </p>
      <ul className="grid min-h-0 flex-1 grid-cols-3 gap-2">
        {preview.screens.map((screen) => (
          <li key={screen.url} className="flex min-w-0 flex-col gap-1">
            <div className="relative aspect-[4/3] overflow-hidden border border-pulse-rule bg-muted">
              <Shot src={screen.url} />
            </div>
            <span className="truncate text-[8px] leading-3 text-foreground/60">{screen.name ?? "Screen"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CaseStudy({ preview, project }: { preview: LinkPreview; project?: string }) {
  return (
    <div className="absolute inset-0">
      {preview.image && <Shot src={preview.image} drift />}
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
      <div className="absolute inset-x-3 bottom-3 flex flex-col items-start gap-1">
        <span className="rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-bold text-black">Case study</span>
        {project && <span className="font-heading text-base leading-tight font-bold text-white">{project}</span>}
      </div>
    </div>
  );
}

function Plain({ preview, kind }: { preview: LinkPreview; kind: LinkKind }) {
  const Icon = KIND_ICON[kind];
  return (
    <div className="absolute inset-0 grid place-items-center bg-muted">
      <div className="flex flex-col items-center gap-2 text-foreground/45">
        <Icon aria-hidden className="size-8" strokeWidth={1.5} />
        <span className="text-[11px]">{preview.host}</span>
      </div>
    </div>
  );
}

export function PreviewVisual({ preview, kind, title, project }: { preview: LinkPreview; kind: LinkKind; title: string; project?: string }) {
  const hasScreens = preview.screens.length > 0;
  let visual;
  if (!hasScreens && !preview.image) visual = <Plain preview={preview} kind={kind} />;
  else if (kind === "Figma") visual = <FigmaCanvas preview={preview} />;
  else if (kind === "Drive") visual = <DriveFolder preview={preview} title={title} />;
  else if (kind === "Case study") visual = <CaseStudy preview={preview} project={project} />;
  else visual = <BrowserWindow preview={preview} kind={kind} />;
  return <div className="relative aspect-[16/10] overflow-hidden border-b border-pulse-rule bg-muted">{visual}</div>;
}
