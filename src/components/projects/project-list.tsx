import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS } from "@/lib/constants";
import { formatYear } from "@/lib/format";
import { tagLabel, type TagCatalog } from "@/lib/tag-catalog";
import type { ProjectGridItem } from "@/server/services/projects";
import { ProjectSourcePill } from "@/components/ask/project-source-pill";
import { CompletenessBar } from "./completeness-bar";

// The record's violet small caps, as on the project page and the cards.
const HEAD = "px-4 py-3 text-left text-[11px] font-bold tracking-[0.16em] text-pulse-accent uppercase";
const CELL = "px-4 py-4 align-middle";

/**
 * The same projects as the grid, one row each, for scanning many at once.
 * Columns drop away on narrow screens; the name and completeness always stay.
 */
export function ProjectList({ items, catalog }: { items: ProjectGridItem[]; catalog: TagCatalog }) {
  return (
    // A square, ruled table like the project page, so the list and the cards are the same records.
    <div className="overflow-hidden border border-pulse-rule bg-card">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Projects</caption>
        <thead className="border-b border-pulse-rule">
          <tr>
            <th scope="col" className={HEAD}>Project</th>
            <th scope="col" className={`${HEAD} hidden md:table-cell`}>Industry</th>
            <th scope="col" className={`${HEAD} hidden lg:table-cell`}>Type</th>
            <th scope="col" className={`${HEAD} hidden md:table-cell`}>Lead</th>
            <th scope="col" className={`${HEAD} hidden sm:table-cell`}>Delivered</th>
            <th scope="col" className={`${HEAD} text-right`}>Complete</th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ project, leadDesigner, completeness, coverUrl }) => {
            const [firstType, ...otherTypes] = project.product_types;
            return (
              // The stretched link in the name cell makes the whole row clickable with one tab stop.
              <tr key={project.id} className="group relative border-b border-pulse-rule transition-colors last:border-b-0 duration-300 focus-within:bg-muted/60 hover:bg-muted/60">
                <td className={CELL}>
                  <div className="flex items-center gap-4">
                    {/* Pulse's 40px thumbnail of the cover; an empty tile keeps the names lined up when there's none. */}
                    <div aria-hidden className="relative hidden h-10 w-16 shrink-0 overflow-hidden border border-pulse-rule bg-muted sm:block">
                      {coverUrl && <Image src={coverUrl} alt="" fill sizes="64px" unoptimized className="object-cover object-top" />}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="font-heading text-[17px] leading-snug font-bold tracking-[-0.01em] after:absolute after:inset-0 focus:outline-none group-hover:underline group-hover:decoration-foreground/40 group-hover:underline-offset-4"
                        >
                          {project.name}
                        </Link>
                        <ProjectSourcePill source={project.source} />
                        {project.review_status === "draft" && <Badge variant="secondary">Draft</Badge>}
                        {project.nda && <Badge variant="outline">NDA</Badge>}
                      </div>
                      <span className="text-muted-foreground">{project.client_name ?? "Client not recorded"}</span>
                    </div>
                  </div>
                </td>
                <td className={`${CELL} hidden text-soft-foreground md:table-cell`}>{tagLabel(catalog.industry, project.industry)}</td>
                <td className={`${CELL} hidden text-soft-foreground lg:table-cell`}>
                  {firstType ? tagLabel(catalog.product_types, firstType) : "—"}
                  {otherTypes.length > 0 && <span className="text-muted-foreground"> +{otherTypes.length}</span>}
                </td>
                <td className={`${CELL} hidden md:table-cell`}>{leadDesigner?.name ?? <span className="text-muted-foreground">Not recorded</span>}</td>
                <td className={`${CELL} hidden text-soft-foreground tabular-nums sm:table-cell`}>
                  {project.delivery_date ? formatYear(project.delivery_date) : PROJECT_STATUS.labels[project.status]}
                </td>
                <td className={CELL}>
                  <div className="flex justify-end">
                    <CompletenessBar completeness={completeness} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
