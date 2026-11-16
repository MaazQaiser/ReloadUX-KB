import type { AnswerBlock } from "@/schemas/answer-blocks";
import type { AnswerProject } from "@/schemas/answer";
import { BriefBlock } from "./brief-block";
import { DeliverablesBlock, ScopeBlock, TeamBlock, VisualsBlock } from "./detail-blocks";
import { ClosestMatchBlock, NotRecordedBlock, SearchScopeBlock } from "./gap-blocks";
import { LinksBlock } from "./links-block";
import { ProjectCards } from "./project-list-block";
import { ScreensBlock } from "./screens-block";

/**
 * An answer's rich parts in the order the server sent them. Follow-ups and
 * choices aren't drawn here: the thread shows them under the latest answer
 * and in the composer, and only until the next question (Pulse).
 */
export function AnswerBlocks({
  blocks,
  projects,
  onOpenProject,
}: {
  blocks: readonly AnswerBlock[];
  projects: readonly AnswerProject[];
  onOpenProject: (slug: string) => void;
}) {
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  return (
    // Sections 48px apart, and 48px from the answer's text above and its actions below (24px of the
    // answer's own gap plus this margin), so each part of the record starts clearly on its own.
    <div className="my-6 flex flex-col gap-12">
      {blocks.map((block, index) => {
        const key = `${block.kind}-${index}`;
        switch (block.kind) {
          case "project_list":
            return (
              <ProjectCards
                key={key}
                projects={block.slugs.flatMap((slug) => bySlug.get(slug) ?? [])}
                onOpen={onOpenProject}
                heading={block.heading}
                total={block.total}
                seeAll={block.see_all}
              />
            );
          case "brief":
            return <BriefBlock key={key} block={block} />;
          case "scope":
            return <ScopeBlock key={key} block={block} />;
          case "deliverables":
            return <DeliverablesBlock key={key} block={block} />;
          case "team":
            return <TeamBlock key={key} block={block} />;
          case "links":
            return <LinksBlock key={key} block={block} />;
          case "visuals":
            return <VisualsBlock key={key} block={block} />;
          case "screens":
            return <ScreensBlock key={key} block={block} onOpenProject={onOpenProject} />;
          case "closest_match":
            return <ClosestMatchBlock key={key} block={block} />;
          case "search_scope":
            return <SearchScopeBlock key={key} block={block} />;
          case "not_recorded":
            return <NotRecordedBlock key={key} block={block} />;
          case "choices":
          case "follow_ups":
            return null;
        }
      })}
    </div>
  );
}
