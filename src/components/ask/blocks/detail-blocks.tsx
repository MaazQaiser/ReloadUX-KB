import Image from "next/image";
import { ViewImageButton } from "@/components/image-viewer/image-viewer";
import { PeopleList } from "@/components/people-list";
import type { BlockOf } from "@/schemas/answer-blocks";
import { LinkedTags } from "@/components/linked-tags";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { framePreview } from "@/lib/link-preview";
import { cn } from "@/lib/utils";
import { TYPE } from "../pulse-classes";
import { BlockSection, ChipList, Rows, StoryText } from "./parts";

/** What was in it: flows, features, who it was for, then the problem it solved. */
export function ScopeBlock({ block }: { block: BlockOf<"scope"> }) {
  return (
    <BlockSection label="What was in it">
      {block.groups.length > 0 && <Rows rows={block.groups.map((group) => ({ label: group.label, value: <ChipList values={group.values} /> }))} />}
      <StoryText label="The challenge" text={block.challenge} />
    </BlockSection>
  );
}

/** What we built: the products and services (each opening the work it names, where recorded), then how the work went. */
export function DeliverablesBlock({ block }: { block: BlockOf<"deliverables"> }) {
  return (
    <BlockSection label="What we built">
      {block.groups.length > 0 && (
        <Rows rows={block.groups.map((group) => ({ label: group.label, value: <LinkedTags tags={group.values} label={`${block.name}: ${group.label}`} /> }))} />
      )}
      <StoryText label="What we did" text={block.what_we_did} />
      <StoryText label="Outcomes" text={block.outcomes} />
    </BlockSection>
  );
}

/** Everyone on the project by role, then who we delivered to. */
export function TeamBlock({ block }: { block: BlockOf<"team"> }) {
  const rows = [
    ...block.members.map((member) => ({ label: member.role, value: <PeopleList names={member.people} /> })),
    ...(block.client_contact ? [{ label: "Delivered to", value: block.client_contact }] : []),
  ];
  return (
    <BlockSection label="Who worked on it">
      {rows.length > 0 ? <Rows rows={rows} /> : <p className={cn(TYPE.small, "text-foreground/70")}>No one is recorded on the team yet.</p>}
    </BlockSection>
  );
}

/** Screens in Pulse's preview size, square and ruled like all record media; the caption doubles as alt text. Says so plainly when there are none. */
export function VisualsBlock({ block }: { block: BlockOf<"visuals"> }) {
  return (
    <BlockSection label="Screens">
      {block.screens.length === 0 ? (
        <p className={cn(TYPE.small, "text-foreground/70")}>No screens uploaded yet. Editors can add them from the project&apos;s edit page.</p>
      ) : (
        <ul className="flex snap-x gap-3 overflow-x-auto pb-1">
          {block.screens.map((screen, index) => (
            <li key={screen.url} className="w-56 shrink-0 snap-start">
              <figure className="flex flex-col gap-2">
                <ViewImageButton
                  images={block.screens.map((item) => ({ url: item.url, caption: item.caption, project: { slug: block.slug, name: block.name }, figmaLink: item.figma_link }))}
                  index={index}
                  label={`View ${screen.caption ?? `${block.name} screen`}`}
                  className="relative block aspect-[16/10] overflow-hidden border border-pulse-rule bg-muted outline-none transition-shadow duration-300 hover:shadow-pulse-soft-lg focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:transition-none"
                >
                  {/* Our auth-checked file route; Next's optimiser fetches anonymously, so it's skipped. */}
                  <Image src={screen.url} alt={screen.caption ?? `${block.name} screen`} fill sizes="224px" unoptimized className="object-cover object-top" />
                </ViewImageButton>
                {(screen.caption || screen.figma_link) && (
                  <figcaption className={cn(TYPE.small, "flex flex-col gap-1 text-foreground/90")}>
                    {screen.caption}
                    {screen.figma_link && (
                      <LinkPreviewCard url={screen.figma_link} title={screen.caption ?? "Figma frame"} kind="Figma" preview={framePreview(screen.figma_link, screen)} project={block.name}>
                        <a
                          href={screen.figma_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-fit text-xs text-foreground/70 underline decoration-border underline-offset-4 transition-colors duration-300 hover:text-foreground"
                        >
                          Figma frame<span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </LinkPreviewCard>
                    )}
                  </figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>
      )}
      {block.total > block.screens.length && (
        <p className={cn(TYPE.small, "text-foreground/70")}>
          {block.screens.length} of {block.total} shown; the rest are on the project page.
        </p>
      )}
    </BlockSection>
  );
}
