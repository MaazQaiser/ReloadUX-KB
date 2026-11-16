import "server-only";
import { formatDate, formatWeeks } from "@/lib/format";
import { withTagLinks } from "@/lib/tag-links";
import type { BlockOf } from "@/schemas/answer-blocks";
import type { ProjectBrief } from "@/server/services/project-brief";

/**
 * Answer blocks built from a project brief: every value is a database fact,
 * already a display label, so the chat never shows anything a record didn't
 * hold (SPEC answer rule 2). The preview uses these today; the real agent
 * can request the same blocks once its tools ask for them.
 */

const MAX_BLOCK_TEXT = 4000;

/** Long story fields are cut at a sentence end where one is near, so a block stays readable. */
export function clip(text: string, max = MAX_BLOCK_TEXT): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const sentenceEnd = cut.lastIndexOf(". ");
  return sentenceEnd > max * 0.6 ? cut.slice(0, sentenceEnd + 1) : `${cut.trimEnd()}…`;
}

const clipOrNull = (text: string | undefined) => (text ? clip(text) : null);
const ref = (brief: ProjectBrief) => ({ slug: brief.slug, name: brief.name });
const nonEmpty = <T>(groups: { label: string; values: T[] }[]) => groups.filter((group) => group.values.length > 0);

export function briefMeta(brief: Pick<ProjectBrief, "industry" | "status" | "year">): string[] {
  return [brief.industry, brief.status, ...(brief.year ? [String(brief.year)] : [])];
}

/**
 * A project at a glance. With clientSafe, the public summary replaces the
 * internal one and the client, country and testimonial are left out; null when
 * the record has no client-safe summary to give.
 */
export function briefBlock(brief: ProjectBrief, { clientSafe = false } = {}): BlockOf<"brief"> | null {
  if (clientSafe && !brief.public_summary) return null;
  const facts = [
    { label: "Type", value: brief.product_types.join(", ") },
    ...(clientSafe ? [] : [{ label: "Country", value: brief.country ?? "" }]),
    { label: "Started", value: brief.start_date ? formatDate(brief.start_date) : "" },
    { label: "Delivered", value: brief.delivery_date ? formatDate(brief.delivery_date) : "" },
    { label: "Duration", value: brief.duration_weeks ? formatWeeks(brief.duration_weeks) : "" },
  ].filter((fact) => fact.value !== "");

  return {
    kind: "brief",
    ...ref(brief),
    client: clientSafe ? null : (brief.client_name ?? null),
    meta: briefMeta(brief),
    nda: brief.nda,
    client_safe: clientSafe,
    summary: clip((clientSafe ? brief.public_summary : brief.summary) ?? brief.summary),
    facts,
    metrics: clientSafe ? [] : brief.metrics.slice(0, 6),
    testimonial: clientSafe ? null : clipOrNull(brief.testimonial),
  };
}

/** What was in it: flows, AI features, who it was for, and the problem it solved. */
export function scopeBlock(brief: ProjectBrief): BlockOf<"scope"> {
  return {
    kind: "scope",
    ...ref(brief),
    groups: nonEmpty([
      { label: "Flows", values: brief.flows },
      { label: "AI features", values: brief.ai_features },
      { label: "Personas", values: brief.personas },
      { label: "Business model", values: brief.business_model },
    ]),
    challenge: clipOrNull(brief.challenge),
  };
}

/** What we built and how: product types, services, then what we did and what came of it. */
export function deliverablesBlock(brief: ProjectBrief): BlockOf<"deliverables"> {
  return {
    kind: "deliverables",
    ...ref(brief),
    groups: nonEmpty([
      // Each tag with the work it opens, when the record has a link for it.
      { label: "What we made", values: withTagLinks(brief.product_types, brief.tag_links) },
      { label: "Services", values: withTagLinks(brief.services, brief.tag_links) },
    ]),
    what_we_did: clipOrNull(brief.what_we_did),
    outcomes: clipOrNull(brief.outcomes),
  };
}

/** Everyone on the project by role: design first, then the team roles, then the client contact. */
export function teamBlock(brief: ProjectBrief): BlockOf<"team"> {
  const members = [
    { role: "Lead designer", people: brief.lead_designer ? [brief.lead_designer] : [] },
    { role: "Designers", people: brief.designers },
    { role: "Account manager", people: brief.account_manager ? [brief.account_manager] : [] },
    ...brief.team,
  ].filter((member) => member.people.length > 0);
  return { kind: "team", ...ref(brief), members, client_contact: brief.delivered_to ?? null };
}

export function linksBlock(brief: ProjectBrief): BlockOf<"links"> | null {
  const groups = new Map<string, ProjectBrief["links"][number]["link"][]>();
  for (const { group, link } of brief.links) groups.set(group, [...(groups.get(group) ?? []), link]);
  if (groups.size === 0) return null;
  return { kind: "links", ...ref(brief), groups: [...groups].map(([group, links]) => ({ group, links })) };
}

export function visualsBlock(brief: ProjectBrief): BlockOf<"visuals"> {
  return { kind: "visuals", ...ref(brief), screens: brief.screens, total: brief.screens_total };
}

/** The record's empty fields; logged says a gap went to the review queue. Null when nothing is missing. */
export function notRecordedBlock(brief: ProjectBrief, { logged }: { logged: boolean }): BlockOf<"not_recorded"> | null {
  if (brief.missing.length === 0) return null;
  return { kind: "not_recorded", ...ref(brief), fields: brief.missing.slice(0, 30), logged };
}

/** On a No: the nearest record, what of the question it covers and what it doesn't. */
export function closestMatchBlock(
  project: { slug: string; name: string },
  { covers, missing }: { covers: readonly string[]; missing: readonly string[] },
): BlockOf<"closest_match"> | null {
  if (missing.length === 0) return null;
  return { kind: "closest_match", slug: project.slug, name: project.name, covers: covers.slice(0, 6), missing: missing.slice(0, 6) };
}
