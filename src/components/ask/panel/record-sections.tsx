import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { ViewImageButton, type ViewerImage } from "@/components/image-viewer/image-viewer";
import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import { LinkedTags } from "@/components/linked-tags";
import { DetailSection, Field, FieldList, NotRecorded } from "@/components/project-detail/section";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS } from "@/lib/constants";
import { formatDate, formatWeeks } from "@/lib/format";
import { asLinkKind } from "@/lib/link-kind";
import { panelSectionId } from "@/lib/panel-sections";
import { metricValue, splitTestimonial } from "@/lib/story";
import { withTagLinks } from "@/lib/tag-links";
import { cn } from "@/lib/utils";
import type { ProjectBrief } from "@/server/services/project-brief";
import { RECORD_LABEL } from "@/components/record-type";
import { RECORD_CALLOUT } from "../pulse-classes";

/**
 * The drawer's sections, in the project record's language: a violet serif
 * italic heading over ruled rows, sections 48px apart. Container queries (`@container` on the drawer body) set
 * the layout from the drawer's own width, so a wide drawer shows more at once:
 * the cover beside the key facts, the story in three columns, the team in two.
 */

type SectionProps = { brief: ProjectBrief; gallery: ViewerImage[] };

// One label column for every ruled list after the overview, so values line up from section to section.
const ROWS = "grid-cols-[9rem_1fr]";

/** Tags as the project page shows them: grey pills in a ruled row. */
function Tags({ values }: { values: readonly string[] }) {
  if (values.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <li key={value}>
          <Badge variant="secondary">{value}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function Screen({ gallery, index, caption, name, large = false }: { gallery: ViewerImage[]; index: number; caption?: string; name: string; large?: boolean }) {
  const url = gallery[index]?.url ?? "";
  return (
    <ViewImageButton
      images={gallery}
      index={index}
      label={`View ${caption ?? `screen from ${name}`}`}
      className="block w-full outline-none transition-shadow duration-300 hover:shadow-pulse-soft-lg focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:transition-none"
    >
      {/* Square and ruled, like the sheet around it and every record image. */}
      <span className={cn("relative block overflow-hidden border border-pulse-rule bg-muted", large ? "aspect-[16/10]" : "aspect-[4/3]")}>
        <Image src={url} alt={caption ?? `Screenshot from ${name}`} fill sizes={large ? "560px" : "280px"} unoptimized className="object-cover object-top" />
      </span>
    </ViewImageButton>
  );
}

/** The first screen: the cover beside the summary and the facts people check first. */
export function OverviewSection({ brief, gallery }: SectionProps) {
  const cover = brief.screens[0];
  return (
    <section id={panelSectionId(brief.slug, "overview")} aria-labelledby={`${panelSectionId(brief.slug, "overview")}-title`} className="scroll-mt-6">
      <h3 id={`${panelSectionId(brief.slug, "overview")}-title`} tabIndex={-1} className="sr-only">
        Overview
      </h3>
      <div className={cn("grid gap-6", cover && "@[40rem]:grid-cols-[3fr_2fr] @[40rem]:items-start")}>
        {cover && <Screen gallery={gallery} index={0} caption={cover.caption} name={brief.name} large />}
        <div className="flex min-w-0 flex-col gap-5">
          <p className="max-w-[70ch] text-[15px] leading-[1.65]">{brief.summary}</p>
          <FieldList>
            <Field label="Type">
              {brief.product_types.length > 0 ? <LinkedTags tags={withTagLinks(brief.product_types, brief.tag_links)} variant="secondary" /> : null}
            </Field>
            <Field label="Delivered">{brief.delivery_date ? formatDate(brief.delivery_date) : brief.status === PROJECT_STATUS.labels.ongoing ? "Ongoing" : null}</Field>
            <Field label="Duration">{brief.duration_weeks && formatWeeks(brief.duration_weeks)}</Field>
            <Field label="Lead designer">{brief.lead_designer}</Field>
          </FieldList>
        </div>
      </div>
    </section>
  );
}

/** The record's stat row (serif numerals between rules, the first in violet), then the client's words. */
export function ResultsSection({ brief }: SectionProps) {
  const testimonial = brief.testimonial ? splitTestimonial(brief.testimonial) : null;
  return (
    <DetailSection as="h3" level="heading" title="Results" id={panelSectionId(brief.slug, "results")}>
      <div className="flex flex-col gap-6">
        {brief.metrics.length > 0 && (
          <ul className="flex flex-wrap gap-px border-y border-pulse-rule bg-pulse-rule">
            {brief.metrics.map((metric, index) => (
              <li key={metric.label} className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5 bg-background px-4 py-4">
                <span className={cn("font-heading text-2xl leading-none font-bold tracking-[-0.02em] tabular-nums", index === 0 && "text-pulse-accent")}>
                  {metricValue(metric.value)}
                </span>
                <span className="text-[13px] leading-snug text-foreground/70">{metric.label}</span>
              </li>
            ))}
          </ul>
        )}
        {testimonial && (
          <figure className="flex max-w-[70ch] flex-col gap-1.5 border-l-[3px] border-pulse-rule pl-4">
            <blockquote className="font-heading text-base leading-relaxed text-foreground/90 italic">“{testimonial.quote}”</blockquote>
            {testimonial.by && <figcaption className="text-[13px] text-foreground/70">{testimonial.by}</figcaption>}
          </figure>
        )}
      </div>
    </DetailSection>
  );
}

const STORY = [
  ["challenge", "The challenge"],
  ["what_we_did", "What we did"],
  ["outcomes", "Outcomes"],
] as const;

/** The story side by side when there's room, then the client-safe text meant for proposals. */
export function StorySection({ brief }: SectionProps) {
  const parts = STORY.flatMap(([field, label]) => (brief[field] ? [{ label, text: brief[field] }] : []));
  return (
    <DetailSection as="h3" level="heading" title="Story" id={panelSectionId(brief.slug, "story")}>
      <div className="flex flex-col gap-6">
        {parts.length > 0 && (
          <div className="grid gap-6 @[48rem]:grid-cols-3 @[48rem]:gap-8">
            {parts.map((part) => (
              <div key={part.label} className="flex flex-col gap-1.5 border-t border-pulse-rule pt-3">
                <p className="text-[13px] font-bold">{part.label}</p>
                <p className="max-w-[70ch] text-sm leading-[1.6] text-foreground/90">{part.text}</p>
              </div>
            ))}
          </div>
        )}
        {brief.public_summary && (
          <div className={cn(RECORD_CALLOUT, "flex flex-col gap-2 px-5 py-4")}>
            <p className={RECORD_LABEL}>Client-safe summary</p>
            <p className="text-[13px] text-foreground/70">Use this text in proposals, especially for NDA projects.</p>
            <p className="max-w-[70ch] text-sm leading-[1.6]">{brief.public_summary}</p>
          </div>
        )}
      </div>
    </DetailSection>
  );
}

/** What the work covered. The product type leads the overview, so it isn't repeated here. */
export function ScopeSection({ brief }: SectionProps) {
  return (
    <DetailSection as="h3" level="heading" title="Scope" id={panelSectionId(brief.slug, "scope")}>
      <FieldList className={ROWS}>
        <Field label="Services">{brief.services.length > 0 ? <LinkedTags tags={withTagLinks(brief.services, brief.tag_links)} variant="secondary" /> : null}</Field>
        <Field label="Flows">{brief.flows.length > 0 ? <Tags values={brief.flows} /> : null}</Field>
        <Field label="AI features">{brief.ai_features.length > 0 ? <Tags values={brief.ai_features} /> : null}</Field>
        <Field label="Business model">{brief.business_model.length > 0 ? <Tags values={brief.business_model} /> : null}</Field>
        <Field label="Personas">
          {brief.personas.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {brief.personas.map((persona) => (
                <li key={persona}>{persona}</li>
              ))}
            </ul>
          ) : null}
        </Field>
      </FieldList>
    </DetailSection>
  );
}

/** Everyone by role; two ruled columns when the drawer is wide enough. Both lists share one label width, so stacked they read as one. */
export function TeamSection({ brief }: SectionProps) {
  const rows: { label: string; value?: string }[] = [
    { label: "Lead designer", value: brief.lead_designer },
    { label: "Designers", value: brief.designers.length > 0 ? brief.designers.join(", ") : undefined },
    { label: "Account manager", value: brief.account_manager },
    ...brief.team.map((member) => ({ label: member.role, value: member.people.join(", ") })),
    { label: "Delivered to", value: brief.delivered_to },
  ];
  const half = Math.ceil(rows.length / 2);
  return (
    <DetailSection as="h3" level="heading" title="Resources" id={panelSectionId(brief.slug, "team")}>
      <div className="grid @[40rem]:grid-cols-2 @[40rem]:gap-x-8">
        {[rows.slice(0, half), rows.slice(half)].map((column, index) => (
          // On one column the second list continues the first, so only the first keeps its top rule.
          <div key={index} className={cn(index === 1 && "-mt-px @[40rem]:mt-0")}>
            <FieldList className={ROWS}>
              {column.map((row) => (
                <Field key={row.label} label={row.label}>
                  {row.value}
                </Field>
              ))}
            </FieldList>
          </div>
        ))}
      </div>
    </DetailSection>
  );
}

export function TimelineSection({ brief }: SectionProps) {
  return (
    <DetailSection as="h3" level="heading" title="Timeline" id={panelSectionId(brief.slug, "timeline")}>
      <FieldList className={ROWS}>
        <Field label="Started">{brief.start_date && formatDate(brief.start_date)}</Field>
        <Field label="Delivered">{brief.delivery_date && formatDate(brief.delivery_date)}</Field>
        <Field label="Duration">{brief.duration_weeks && formatWeeks(brief.duration_weeks)}</Field>
        {brief.milestones.length > 0 && (
          <Field label="Milestones">
            <ul className="flex flex-col gap-1">
              {brief.milestones.map((milestone) => (
                <li key={milestone.name} className="flex flex-wrap gap-x-2">
                  <span>{milestone.name}</span>
                  <span className="text-foreground/70 tabular-nums">{formatDate(milestone.date)}</span>
                </li>
              ))}
            </ul>
          </Field>
        )}
      </FieldList>
    </DetailSection>
  );
}

/** The screens after the cover, three across when there's room, with a way to the rest. */
export function ScreensSection({ brief, gallery }: SectionProps) {
  const more = brief.screens_total - brief.screens.length;
  return (
    <DetailSection as="h3" level="heading" title="Screens" id={panelSectionId(brief.slug, "screens")}>
      <ul className="grid grid-cols-2 gap-3 @[40rem]:grid-cols-3">
        {brief.screens.slice(1).map((screen, index) => (
          <li key={screen.url}>
            <Screen gallery={gallery} index={index + 1} caption={screen.caption} name={brief.name} />
          </li>
        ))}
      </ul>
      {more > 0 && (
        <Link
          href={`/projects/${brief.slug}`}
          className="inline-flex w-fit items-center gap-1.5 text-sm text-foreground/70 underline decoration-border underline-offset-4 transition-colors duration-300 hover:text-foreground hover:decoration-foreground/40"
        >
          {more} more on the full record
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </DetailSection>
  );
}

export function LinksSection({ brief }: SectionProps) {
  const groups = [...new Set(brief.links.map((item) => item.group))];
  return (
    <DetailSection as="h3" level="heading" title="Links" id={panelSectionId(brief.slug, "links")}>
      {groups.length > 0 ? (
        <FieldList className={ROWS}>
          {groups.map((group) => (
            <Field key={group} label={group}>
              <ul className="flex flex-col gap-1">
                {brief.links
                  .filter((item) => item.group === group)
                  .map(({ link }) => (
                    <li key={link.url}>
                      <LinkPreviewCard url={link.url} title={link.label} kind={asLinkKind(group)} preview={link.preview} project={brief.name}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-foreground/40"
                        >
                          {link.label}
                          <ExternalLink aria-hidden className="size-3 text-foreground/50" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </LinkPreviewCard>
                    </li>
                  ))}
              </ul>
            </Field>
          ))}
        </FieldList>
      ) : (
        <p className="text-[13px]">
          <NotRecorded />
        </p>
      )}
    </DetailSection>
  );
}
