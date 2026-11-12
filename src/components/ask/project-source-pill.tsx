import { PROJECT_SOURCE } from "@/lib/constants";
import type { ProjectSource } from "@/schemas/tags";

/**
 * Marks whether a project record came from seed/demo data or a Notion import.
 * Separate from the Preview badge (answer engine), and uses a text label so
 * colour alone never carries the meaning.
 */
export function ProjectSourcePill({ source }: { source: ProjectSource }) {
  return (
    <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-foreground/70 uppercase">
      {PROJECT_SOURCE.labels[source]}
    </span>
  );
}
