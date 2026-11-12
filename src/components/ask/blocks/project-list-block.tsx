import Link from "next/link";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import type { AnswerProject } from "@/schemas/answer";
import { AnswerProjectCard } from "../answer-project-card";
import { RECORD_HEADING } from "@/components/record-type";

/**
 * The answer's project cards, two to a row (one on phones). A heading marks
 * a closest match as such, and "See all" opens the same filter in Projects,
 * where browsing works better than chat (AI-native research rule 13).
 */
export function ProjectCards({
  projects,
  onOpen,
  heading,
  total,
  seeAll,
}: {
  projects: readonly AnswerProject[];
  onOpen: (slug: string) => void;
  heading?: string;
  total?: number;
  seeAll?: { label: string; href: string };
}) {
  if (projects.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {heading && <h3 className={cn(RECORD_HEADING, "mb-1")}>{heading}</h3>}
      <ul className="grid gap-4 sm:grid-cols-2" aria-label={heading ?? "Matching projects"}>
        {projects.map((project) => (
          <li key={project.slug}>
            <AnswerProjectCard project={project} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {total !== undefined && total > projects.length && (
        <p className="text-sm text-foreground/70">
          Showing {projects.length} of {total}.
        </p>
      )}
      {seeAll && (
        <Link
          href={seeAll.href}
          className="inline-flex w-fit items-center gap-1.5 text-sm text-foreground/70 underline decoration-border underline-offset-4 transition-colors duration-300 hover:text-foreground hover:decoration-foreground/40"
        >
          {seeAll.label}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
