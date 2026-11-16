import "server-only";
import { COMPLETENESS_FIELD_LABELS, type Completeness } from "@/lib/completeness";
import { LINK_GROUPS, PROJECT_STATUS } from "@/lib/constants";
import { formatYear } from "@/lib/format";
import { tagLabel, type CatalogList } from "@/lib/tag-catalog";
import { linkPreview } from "@/lib/link-preview";
import { linkedTags } from "@/lib/tag-links";
import { groupTeamByRole } from "@/lib/team";
import type { Link, Metric, Milestone, PreviewedLink, TagLink } from "@/schemas/common";
import type { Person } from "@/schemas/person";
import type { ProjectSource } from "@/schemas/tags";
import { getProjectDetail } from "@/server/services/projects";
import { getTagCatalog } from "@/server/services/tags";
import { getProjectGallery } from "@/server/services/visuals";

/** How many screenshots a brief carries; the full gallery is on the project page. */
const BRIEF_SCREENS = 4;

/**
 * Everything the Ask screen shows about one project (its side panel and
 * the answer blocks), with tags and people already turned into display
 * names. Facts come straight from the record; missing ones stay undefined
 * so the screen can say "not recorded".
 */
export interface ProjectBrief {
  slug: string;
  name: string;
  client_name?: string;
  country?: string;
  nda: boolean;
  /** mock = seed/demo; notion = imported from Notion. Shown as a pill on the Ask card and panel. */
  source: ProjectSource;
  industry: string;
  status: string;
  /** Delivery year, or start year while it's ongoing. */
  year?: number;
  product_types: string[];
  services: string[];
  /** The link each product type or service opens, by its label (the record's own links; see lib/tag-links). */
  tag_links: Record<string, TagLink>;
  ai_features: string[];
  flows: string[];
  business_model: string[];
  personas: string[];
  summary: string;
  challenge?: string;
  what_we_did?: string;
  outcomes?: string;
  testimonial?: string;
  metrics: Metric[];
  public_summary?: string;
  lead_designer?: string;
  designers: string[];
  account_manager?: string;
  /** The rest of the team by role, in the fixed role order. */
  team: { role: string; people: string[] }[];
  delivered_to?: string;
  start_date?: Date;
  delivery_date?: Date;
  duration_weeks?: number;
  milestones: Milestone[];
  /** The project's links by group, each with its hover card. */
  links: { group: string; link: PreviewedLink }[];
  screens: { url: string; caption?: string; figma_link?: string }[];
  /** All of the project's screenshots, not just the ones in `screens`. */
  screens_total: number;
  /** Completeness fields the record doesn't have yet, as people read them ("case study"). */
  missing: string[];
  /** The record's completeness score, for the same callout the project page shows. */
  completeness: Completeness;
}

function personName(person: Person | null): string | undefined {
  if (!person) return undefined;
  return person.active ? person.name : `${person.name} (former)`;
}

const labels = (list: CatalogList, keys: readonly string[]) => keys.map((key) => tagLabel(list, key));

export async function getProjectBrief(slug: string): Promise<ProjectBrief | null> {
  const detail = await getProjectDetail(slug);
  if (!detail) return null;
  const { project, people, completeness } = detail;
  const [catalog, gallery] = await Promise.all([getTagCatalog(), getProjectGallery(project.id)]);
  const screens = [...gallery.filter((visual) => visual.is_cover), ...gallery.filter((visual) => !visual.is_cover)];
  const yearDate = project.delivery_date ?? project.start_date;
  // Every link's hover card, from the project's own screens and summary.
  const previewed = <T extends Link>(link: T) => ({ ...link, preview: linkPreview(link, { screens, summary: project.summary }) });

  return {
    slug: project.slug,
    name: project.name,
    client_name: project.client_name,
    country: project.country,
    nda: project.nda,
    source: project.source,
    industry: tagLabel(catalog.industry, project.industry),
    status: PROJECT_STATUS.labels[project.status],
    year: yearDate && formatYear(yearDate),
    product_types: labels(catalog.product_types, project.product_types),
    services: labels(catalog.services, project.services),
    tag_links: Object.fromEntries(
      [...linkedTags(project.product_types, catalog.product_types, project), ...linkedTags(project.services, catalog.services, project)].flatMap(
        ({ label, link }) => (link ? [[label, previewed(link)]] : []),
      ),
    ),
    // "none" records that we checked; as a fact about the work it reads as an empty list.
    ai_features: labels(catalog.ai_features, project.ai_features.filter((feature) => feature !== "none")),
    flows: labels(catalog.flows, project.flows),
    business_model: labels(catalog.business_model, project.business_model),
    personas: project.personas,
    summary: project.summary,
    challenge: project.challenge,
    what_we_did: project.what_we_did,
    outcomes: project.outcomes,
    testimonial: project.testimonial,
    metrics: project.metrics,
    public_summary: project.public_summary,
    lead_designer: personName(people.lead_designer),
    designers: people.designers.flatMap((person) => personName(person) ?? []),
    account_manager: personName(people.account_manager),
    team: groupTeamByRole(people.team).map((group) => ({
      role: group.label,
      people: group.people.flatMap((person) => personName(person) ?? []),
    })),
    delivered_to: project.delivered_to && [project.delivered_to.name, project.delivered_to.role].filter(Boolean).join(", "),
    start_date: project.start_date,
    delivery_date: project.delivery_date,
    duration_weeks: project.duration_weeks,
    milestones: project.milestones,
    links: LINK_GROUPS.flatMap(([field, group]) => project[field].map((link) => ({ group, link: previewed(link) }))),
    screens: screens
      .slice(0, BRIEF_SCREENS)
      .map((visual) => ({ url: visual.url, caption: visual.caption, ...(visual.figma_link && { figma_link: visual.figma_link }) })),
    screens_total: gallery.length,
    missing: completeness.missing.map((field) => COMPLETENESS_FIELD_LABELS[field]),
    completeness,
  };
}
