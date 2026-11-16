import Image from "next/image";
import Link from "next/link";
import { RECORD_LABEL } from "@/components/record-type";
import { Badge } from "@/components/ui/badge";
import { TagBadges } from "@/components/tag-badges";
import { PROJECT_STATUS } from "@/lib/constants";
import { tagLabel, type TagCatalog } from "@/lib/tag-catalog";
import { formatYear } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProjectGridItem } from "@/server/services/projects";
import { ProjectSourcePill } from "@/components/ask/project-source-pill";
import { CompletenessBar } from "./completeness-bar";

/**
 * A project as its record page shows it, in small:
 * a square, ruled card with the cover edge to edge, violet small caps, the serif
 * name and a ruled footer. At rest it's a document; on hover it lifts 2px into
 * Pulse's soft shadow, so it reads as something to open.
 */
export function ProjectCard({ item: { project, leadDesigner, completeness, coverUrl }, catalog }: { item: ProjectGridItem; catalog: TagCatalog }) {
  const aiFeatures = project.ai_features.filter((feature) => feature !== "none");
  const when = project.delivery_date
    ? `Delivered ${formatYear(project.delivery_date)}`
    : PROJECT_STATUS.labels[project.status];

  return (
    <article className="group relative flex h-full flex-col border border-pulse-rule bg-card transition-all duration-300 ease-pulse focus-within:-translate-y-0.5 focus-within:shadow-pulse-soft-lg hover:-translate-y-0.5 hover:shadow-pulse-soft-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {/* Edge to edge, so there's one frame, not a card inside a card. The name below labels it, so it's decorative. */}
      {coverUrl && (
        <div className="relative aspect-[16/10] overflow-hidden border-b border-pulse-rule bg-muted">
          {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
          <Image src={coverUrl} alt="" fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" unoptimized className="object-cover object-top" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <p className={cn(RECORD_LABEL, "capitalize")}>
            {tagLabel(catalog.industry, project.industry)} · {when}
          </p>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <ProjectSourcePill source={project.source} />
            {project.review_status === "draft" && <Badge variant="secondary">Draft</Badge>}
            {project.nda && <Badge variant="outline">NDA</Badge>}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="font-heading text-[22px] leading-[1.15] font-bold tracking-[-0.02em] break-words">
            {/* The stretched link makes the whole tile clickable with one tab stop. */}
            <Link
              href={`/projects/${project.slug}`}
              className="after:absolute after:inset-0 focus:outline-none focus-visible:after:ring-4 focus-visible:after:ring-ring/15"
            >
              {project.name}
            </Link>
          </h2>
          <p className="text-sm text-pulse-secondary">{project.client_name ?? "Client not recorded"}</p>
        </div>
        <p className="line-clamp-3 text-sm leading-relaxed text-foreground/70">{project.summary}</p>
        <div className="mt-auto flex flex-col gap-2">
          <TagBadges list={catalog.product_types} values={project.product_types} variant="outline" />
          {aiFeatures.length > 0 && <TagBadges list={catalog.ai_features} values={aiFeatures} />}
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-pulse-rule pt-4 text-[13px] text-pulse-tertiary">
          <p>
            Lead <span className="text-foreground">{leadDesigner?.name ?? "not recorded"}</span>
          </p>
          <CompletenessBar completeness={completeness} />
        </div>
      </div>
    </article>
  );
}
