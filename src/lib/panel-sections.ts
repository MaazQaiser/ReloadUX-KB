import type { ProjectBrief } from "@/server/services/project-brief";

/**
 * The project drawer's sections, in reading order, for its jump bar. Results,
 * Story and Screens appear only when the record has them; the rest always
 * show, and say "not recorded" for what's missing (SPEC rule 2).
 */
export const PANEL_SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "results", label: "Results" },
  { key: "story", label: "Story" },
  { key: "scope", label: "Scope" },
  { key: "team", label: "Resources" },
  { key: "timeline", label: "Timeline" },
  { key: "screens", label: "Screens" },
  { key: "links", label: "Links" },
] as const;

export type PanelSectionKey = (typeof PANEL_SECTIONS)[number]["key"];

export interface PanelSection {
  key: PanelSectionKey;
  label: string;
  /** The section's element id, unique to the project. */
  id: string;
}

export const panelSectionId = (slug: string, key: PanelSectionKey) => `panel-${slug}-${key}`;

type BriefParts = Pick<ProjectBrief, "slug" | "metrics" | "testimonial" | "challenge" | "what_we_did" | "outcomes" | "public_summary" | "screens" | "screens_total">;

export function panelSections(brief: BriefParts): PanelSection[] {
  const shown: Record<PanelSectionKey, boolean> = {
    overview: true,
    results: brief.metrics.length > 0 || Boolean(brief.testimonial),
    story: Boolean(brief.challenge || brief.what_we_did || brief.outcomes || brief.public_summary),
    scope: true,
    team: true,
    timeline: true,
    // The cover leads the overview; this is for the rest.
    screens: brief.screens.length > 1 || brief.screens_total > brief.screens.length,
    links: true,
  };
  return PANEL_SECTIONS.filter((section) => shown[section.key]).map((section) => ({ ...section, id: panelSectionId(brief.slug, section.key) }));
}
