"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import type { ViewerImage } from "@/components/image-viewer/image-viewer";
import { CompletenessMeter } from "@/components/project-detail/completeness-meter";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SheetBody, SheetDescription, SheetEyebrow, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { panelSections, type PanelSectionKey } from "@/lib/panel-sections";
import type { ProjectBrief } from "@/server/services/project-brief";
import { ProjectSourcePill } from "../project-source-pill";
import { LinksSection, OverviewSection, ResultsSection, ScopeSection, ScreensSection, StorySection, TeamSection, TimelineSection } from "./record-sections";
import { SectionNav } from "./section-nav";
import { useSectionSpy } from "./use-section-spy";

const SECTIONS: Record<PanelSectionKey, typeof OverviewSection> = {
  overview: OverviewSection,
  results: ResultsSection,
  story: StorySection,
  scope: ScopeSection,
  team: TeamSection,
  timeline: TimelineSection,
  screens: ScreensSection,
  links: LinksSection,
};

/**
 * The whole record in a peek: the header with a way up to the full page, a
 * jump bar for its sections, and every section on one scroll, laid out for
 * the drawer's width. Completeness comes last: it's about the record, not the
 * project.
 */
export function BriefView({ brief }: { brief: ProjectBrief }) {
  const body = useRef<HTMLDivElement>(null);
  const sections = panelSections(brief);
  const { active, jump } = useSectionSpy(
    body,
    sections.map((section) => section.id),
  );
  // Every screen in the panel is one set in the viewer, cover first.
  const gallery: ViewerImage[] = brief.screens.map((screen) => ({ url: screen.url, caption: screen.caption, figmaLink: screen.figma_link }));

  return (
    <>
      <SheetHeader className="pb-5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-2">
            <SheetEyebrow className="capitalize">
              {brief.industry} · {brief.status}
            </SheetEyebrow>
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle>{brief.name}</SheetTitle>
              <ProjectSourcePill source={brief.source} />
              {brief.nda && <Badge variant="outline">NDA</Badge>}
            </div>
            <SheetDescription>
              {brief.client_name ?? "Client not recorded"}
              {brief.country && ` · ${brief.country}`}
            </SheetDescription>
          </div>
          {/* The peek's way up to the full page (HubSpot's "view record", Notion's open as page). */}
          <Link href={`/projects/${brief.slug}`} className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0" })}>
            Open full record
            <ArrowUpRight aria-hidden />
          </Link>
        </div>
      </SheetHeader>

      <SectionNav sections={sections} active={active} onJump={jump} />

      <SheetBody ref={body} className="@container gap-12 pb-16">
        {sections.map((section) => {
          const Section = SECTIONS[section.key];
          return <Section key={section.id} brief={brief} gallery={gallery} />;
        })}
        <CompletenessMeter completeness={brief.completeness} />
      </SheetBody>
    </>
  );
}
