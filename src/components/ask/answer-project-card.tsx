import Image from "next/image";
import { ExternalLink, Maximize2 } from "lucide-react";
import { ViewImageButton } from "@/components/image-viewer/image-viewer";
import { TagBadges } from "@/components/tag-badges";
import type { AnswerProject } from "@/schemas/answer";
import { builtInCatalog, tagLabel } from "@/lib/tag-catalog";
import { cn } from "@/lib/utils";
import { RECORD_LABEL } from "@/components/record-type";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { guessLinkKind } from "@/lib/link-kind";
import { linkHost } from "@/lib/link-preview";
import { ProjectSourcePill } from "./project-source-pill";
import { NDA_PILL, TYPE } from "./pulse-classes";

// Built-in labels are enough here; a value added in Settings falls back to a readable key.
const BUILT_IN = builtInCatalog();

/**
 * A matching project in an answer: enough to judge the match without opening
 * it (who, when, what, why). It's the same square record card as the Projects
 * grid, so a project looks the same wherever it appears. The whole card opens
 * the project panel; its links still work on their own.
 */
export function AnswerProjectCard({ project, onOpen }: { project: AnswerProject; onOpen: (slug: string) => void }) {
  const meta = [tagLabel(BUILT_IN.industry, project.industry), project.status, project.year].filter(Boolean).join(" · ");
  return (
    <article className="relative flex h-full flex-col border border-pulse-rule bg-card transition-all duration-300 ease-pulse focus-within:-translate-y-0.5 focus-within:shadow-pulse-soft-lg hover:-translate-y-0.5 hover:shadow-pulse-soft-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {project.cover_url && (
        // Above the card's stretched button: the cover opens the image, the rest of the card opens the project.
        <ViewImageButton
          images={[{ url: project.cover_url, caption: `${project.name}: cover screen`, project: { slug: project.slug, name: project.name }, nda: project.nda }]}
          label={`View ${project.name}'s cover screen`}
          // Edge to edge, so there's one frame, not a card inside a card.
          className="group/cover relative z-10 block aspect-[16/10] overflow-hidden border-b border-pulse-rule bg-muted outline-none focus-visible:ring-4 focus-visible:ring-ring/15 focus-visible:ring-inset"
        >
          {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
          <Image src={project.cover_url} alt="" fill sizes="(min-width: 640px) 400px, 100vw" unoptimized className="object-cover object-top" />
          <span
            aria-hidden
            className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-background/85 text-foreground/80 opacity-0 shadow-pulse-soft backdrop-blur transition-opacity duration-300 group-hover/cover:opacity-100 group-focus-visible/cover:opacity-100 motion-reduce:transition-none"
          >
            <Maximize2 className="size-4" />
          </span>
        </ViewImageButton>
      )}
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className={cn(RECORD_LABEL, "capitalize")}>{meta}</p>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <ProjectSourcePill source={project.source} />
            {project.nda && <span className={NDA_PILL}>NDA</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <h3 className={cn(TYPE.subtitle, "break-words")}>
            {/* The stretched button makes the whole card open the panel with one tab stop. */}
            <button
              type="button"
              onClick={() => onOpen(project.slug)}
              aria-haspopup="dialog"
              className="text-left after:absolute after:inset-0 focus:outline-none focus-visible:after:ring-4 focus-visible:after:ring-ring/15"
            >
              {project.name}
              <span className="sr-only">: show project details</span>
            </button>
          </h3>
          {project.client_name && <p className={cn(TYPE.small, "text-foreground/70")}>{project.client_name}</p>}
        </div>
        <p className={cn(TYPE.small, "text-foreground/90")}>{project.why}</p>
        <TagBadges list={BUILT_IN.product_types} values={project.product_types} variant="outline" />
        {project.lead_designer && (
          <p className={cn(TYPE.caption, "text-foreground/70")}>
            Lead <span className="text-foreground">{project.lead_designer}</span>
          </p>
        )}
        {project.links.length > 0 && (
          <ul className="relative z-10 mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-pulse-rule pt-3 text-sm">
            {project.links.map((link) => (
              <li key={link.url}>
                {/* The card's cover stands in for the place: a card carries no other screens. */}
                <LinkPreviewCard
                  url={link.url}
                  title={link.label}
                  kind={guessLinkKind(link.url)}
                  project={project.name}
                  preview={{
                    host: linkHost(link.url),
                    ...(project.cover_url && { image: project.cover_url }),
                    screens: project.cover_url ? [{ url: project.cover_url, name: project.name }] : [],
                    note: project.why,
                  }}
                >
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-foreground/60 transition-colors duration-300 hover:text-foreground"
                >
                  {link.label}
                  <ExternalLink aria-hidden className="size-3" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                </LinkPreviewCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
