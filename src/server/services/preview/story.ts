import { listPhrase } from "@/lib/list-phrase";
import { teamRoleHeading } from "@/lib/team";
import type { AnswerBlock } from "@/schemas/answer-blocks";
import type { ProjectBrief } from "@/server/services/project-brief";
import type { Section } from "./intent";
import { count, isFormer, metricsLine, personasPhrase, plainName, productPhrase, servicesSpan, spoken, whenPhrase } from "./phrases";

/**
 * The brief above an answer about one project (docs/voice/answer-persona.md §6):
 * a bold headline, then the few lines that answer the question. The blocks
 * below hold the record, so a story field a shown block carries isn't repeated.
 */

type Shown = ReadonlySet<AnswerBlock["kind"]>;

const bold = (text: string) => `**${text}**`;
/** Record text on one line, with nothing that would read as formatting. */
const fact = (text: string) => text.replace(/\s+/g, " ").replace(/\*{2,}/g, "*").trim();
const bullets = (items: readonly string[]) => items.map((item) => `• ${item}`).join("\n");
const sections = (parts: readonly (string | null | false | undefined)[]) => parts.filter(Boolean).join("\n\n");

export function teamSize(brief: ProjectBrief): number {
  const names = [brief.lead_designer, ...brief.designers, brief.account_manager, ...brief.team.flatMap((member) => member.people)];
  return new Set(names.filter(Boolean)).size;
}

const people = (n: number) => count(n, "person", "people");

/** "**Admitly**: an education web app and dashboard for Northgate University, delivered in June 2025 after 24 weeks." */
export function headline(brief: ProjectBrief): string {
  const client = brief.client_name ? ` for ${fact(brief.client_name)}` : "";
  return `${bold(brief.name)}: ${productPhrase(brief.product_types, brief.industry)}${client}, ${whenPhrase(brief)}.`;
}

const hasStory = (brief: ProjectBrief) => Boolean(brief.challenge || brief.what_we_did || brief.outcomes || brief.metrics.length > 0);

/** The person to start with: the lead designer, or the next on record if they've left. */
export function whoToAsk(brief: ProjectBrief): string | null {
  const lead = brief.lead_designer;
  const designers = brief.designers.filter((name) => name !== lead && !isFormer(name));
  const next = [...designers, ...(brief.account_manager && !isFormer(brief.account_manager) ? [brief.account_manager] : [])][0];
  if (lead && !isFormer(lead)) return `${lead} led the design${designers.length > 0 ? `, with ${listPhrase(designers)}` : ""}.`;
  if (lead) return `${plainName(lead)} led the design and has since left reloadux${next ? `; ask ${next} instead` : ""}.`;
  if (brief.account_manager) return `${plainName(brief.account_manager)} manages the account.`;
  return null;
}

/** NDA, and on answers about the work, a record that stops at its summary. */
function worthKnowing(brief: ProjectBrief, ndaLine: string, { aboutWork = true } = {}): string | null {
  const notes = [
    brief.nda ? ndaLine : null,
    aboutWork && !hasStory(brief) ? `The record stops at a summary so far: no story or results${teamSize(brief) === 0 ? ", and no team" : ""} yet.` : null,
  ].filter(Boolean);
  return notes.length > 0 ? `${bold("Worth knowing.")} ${notes.join(" ")}` : null;
}

const ndaDetails = (brief: ProjectBrief) => `${brief.name} is under NDA: share these details only inside reloadux.`;
const labelled = (label: string, text: string | null | undefined) => (text ? `${bold(label)} ${text}` : null);

function buildText(brief: ProjectBrief, shown: Shown): string {
  const span = servicesSpan(brief.services);
  const built = [
    brief.personas.length > 0 && `For ${personasPhrase(brief.personas)}`,
    span && (span.startsWith("from ") ? `Our part ran ${span}` : `Our part: ${span}`),
    !shown.has("scope") && brief.flows.length > 0 && `${count(brief.flows.length, "flow")}: ${listPhrase(brief.flows.map((flow) => spoken("flows", flow)))}`,
    !shown.has("scope") && brief.ai_features.length > 0 && `With ${listPhrase(brief.ai_features.map((feature) => spoken("ai_features", feature)))}`,
  ].filter((line): line is string => Boolean(line));
  const size = teamSize(brief);
  const who = whoToAsk(brief);
  return sections([
    headline(brief),
    !shown.has("scope") && labelled("The problem.", brief.challenge && fact(brief.challenge)),
    built.length > 0 && `${bold("What we built")}\n${bullets(built)}`,
    !shown.has("brief") && labelled("What changed.", metricsLine(brief.metrics)),
    (who || size > 0) && labelled("Who to ask.", [who, size > 0 ? `${people(size)} in all${shown.has("team") ? ", listed below" : ""}.` : null].filter(Boolean).join(" ")),
    worthKnowing(brief, ndaDetails(brief)),
  ]);
}

// Who to ask about what, from the roles on record, in the order people usually need them.
const ROLE_TOPICS: [string, string][] = [
  [teamRoleHeading("delivery_lead"), "Delivery"],
  [teamRoleHeading("product_manager"), "Product"],
  [teamRoleHeading("ux_researcher"), "Research"],
];

const designersWith = (brief: ProjectBrief) => {
  const others = brief.designers.filter((name) => name !== brief.lead_designer);
  return others.length > 0 ? `, with ${listPhrase(others)}` : "";
};

function teamText(brief: ProjectBrief): string {
  const size = teamSize(brief);
  if (size === 0) return sections([`${bold(`No one is recorded on ${brief.name}'s team yet.`)}`, worthKnowing(brief, ndaDetails(brief), { aboutWork: false })]);
  const lead = brief.lead_designer;
  const roles = ROLE_TOPICS.flatMap(([heading, topic]) => {
    const names = brief.team.find((member) => member.role === heading)?.people ?? [];
    return names.length > 0 ? [`${topic}: ${listPhrase(names)}`] : [];
  });
  const rows = [
    lead && `Design: ${plainName(lead)}, who led it${isFormer(lead) ? " (has since left reloadux)" : ""}${designersWith(brief)}`,
    brief.account_manager && `The client: ${brief.account_manager}, the account manager`,
    ...roles,
  ].filter((row): row is string => Boolean(row));
  return sections([
    `${bold(`${people(size)} worked on ${brief.name}`)}, ${whenPhrase(brief)}.`,
    rows.length > 0 && `${bold("Who to ask")}\n${bullets(rows.slice(0, 4))}`,
    worthKnowing(brief, ndaDetails(brief), { aboutWork: false }),
  ]);
}

function scopeText(brief: ProjectBrief, shown: Shown): string {
  return sections([
    headline(brief),
    !shown.has("brief") && labelled("What it does.", fact(brief.summary)),
    !shown.has("brief") && labelled("What changed.", metricsLine(brief.metrics)),
    labelled("Who to ask.", whoToAsk(brief)),
    worthKnowing(brief, ndaDetails(brief)),
  ]);
}

const LINK_WORDS: Record<string, [one: string, many: (n: number) => string]> = {
  Figma: ["a Figma file", (n) => `${n} Figma files`],
  Prototype: ["a prototype", (n) => `${n} prototypes`],
  Live: ["the live product", (n) => `${n} live links`],
  "Case study": ["a case study", (n) => `${n} case studies`],
  Drive: ["the Drive folder", (n) => `${n} Drive folders`],
};

function linksText(brief: ProjectBrief): string {
  const groups = [...new Set(brief.links.map((link) => link.group))];
  if (groups.length === 0) return sections([bold(`No links are recorded for ${brief.name} yet.`), labelled("Who to ask.", whoToAsk(brief))]);
  const files = groups.map((group) => {
    const n = brief.links.filter((link) => link.group === group).length;
    const [one, many] = LINK_WORDS[group] ?? [`a ${group} link`, (total: number) => `${total} ${group} links`];
    return n === 1 ? one : many(n);
  });
  const start = [
    groups.includes("Case study") && "the case study is the quickest read",
    groups.includes("Figma") && "the Figma files hold the designs",
  ].filter((line): line is string => Boolean(line));
  const first = start[0];
  return sections([
    `${bold(`${brief.name}'s files`)}: ${listPhrase(files)}.`,
    first && labelled("Where to start.", `${first.charAt(0).toUpperCase()}${first.slice(1)}${start[1] ? `; ${start[1]}` : ""}.`),
    brief.nda && labelled("Worth knowing.", `${brief.name} is under NDA: share these links only inside reloadux.`),
  ]);
}

function visualsText(brief: ProjectBrief): string {
  if (brief.screens_total === 0) return sections([bold(`No screens are uploaded for ${brief.name} yet.`), labelled("Who to ask.", whoToAsk(brief))]);
  return sections([
    `${bold(`${count(brief.screens_total, "screen")} from ${brief.name}`)}. Click any screen to see it full size; the arrow keys step through the rest.`,
    brief.nda && labelled("Worth knowing.", `${brief.name} is under NDA, so keep its screens inside the team.`),
  ]);
}

function clientSafeText(brief: ProjectBrief): string {
  if (brief.public_summary) {
    return sections([
      `${bold(`${brief.name}, ready to share.`)} The summary below leaves out the client's name and anything under NDA.`,
      "Read it once before it goes into a proposal.",
    ]);
  }
  const manager = brief.account_manager && !isFormer(brief.account_manager) ? brief.account_manager : null;
  const lead = brief.lead_designer && !isFormer(brief.lead_designer) ? brief.lead_designer : null;
  const owner = manager ? `${manager} manages the account and can add one.` : lead ? `${lead} led the design and can add one.` : null;
  return sections([`${bold(`${brief.name} has no client-safe summary yet`)}, so there's nothing safe to share outside the team.`, labelled("Who to ask.", owner)]);
}

/** "9 people, from research to front-end code", "2 people on UX/UI design", "Our part: UX/UI design". */
function crew(size: number, span: string | null): string {
  if (size === 0) return span?.startsWith("from ") ? `Our part ran ${span}` : `Our part: ${span}`;
  if (!span) return people(size);
  return span.startsWith("from ") ? `${people(size)}, ${span}` : `${people(size)} on ${span}`;
}

// The blocks of an "everything" answer as the closing line names them, in their order on screen.
const BLOCK_NAMES: Partial<Record<AnswerBlock["kind"], string>> = {
  visuals: "the screens",
  scope: "the scope",
  deliverables: "the work",
  team: "the team",
  links: "the files",
};

function everythingText(brief: ProjectBrief, order: readonly AnswerBlock["kind"][]): string {
  const span = servicesSpan(brief.services);
  const size = teamSize(brief);
  const top = brief.metrics[0];
  // Results are shown in the overview block below; the digest names the first and counts the rest.
  const onFile = [brief.flows.length > 0 && count(brief.flows.length, "flow"), brief.screens_total > 0 && count(brief.screens_total, "screen")].filter(
    (part): part is string => Boolean(part),
  );
  const glance = [
    brief.personas.length > 0 && `For ${personasPhrase(brief.personas)}`,
    (size > 0 || span) && crew(size, span),
    onFile.length > 0 && `${listPhrase(onFile)} on file`,
    top && `${brief.metrics.length === 1 ? "Result" : "Results"}: ${top.value} ${top.label}${brief.metrics.length > 1 ? ` and ${brief.metrics.length - 1} more` : ""}`,
  ].filter((line): line is string => Boolean(line));
  // The screens block still shows when there are none, to say so; the closing line only names what has something in it.
  const below = order.flatMap((kind) => (kind === "visuals" && brief.screens_total === 0 ? [] : (BLOCK_NAMES[kind] ?? [])));
  return sections([
    headline(brief),
    glance.length > 0 && `${bold("At a glance")}\n${bullets(glance.map((line) => `${line.charAt(0).toUpperCase()}${line.slice(1)}`))}`,
    labelled("Who to ask.", whoToAsk(brief)),
    worthKnowing(brief, ndaDetails(brief)),
    below.length > 0 && `Everything on record is below: ${listPhrase(below)}.`,
  ]);
}

/**
 * The brief for an answer about one project, led by the section the question
 * asked for. `blocks` are the block kinds the answer shows, in order.
 */
export function projectText(lead: Section, brief: ProjectBrief, blocks: readonly AnswerBlock["kind"][]): string {
  const shown: Shown = new Set(blocks);
  switch (lead) {
    case "client_safe":
      return clientSafeText(brief);
    case "build":
      return buildText(brief, shown);
    case "team":
      return teamText(brief);
    case "scope":
      return scopeText(brief, shown);
    case "links":
      return linksText(brief);
    case "visuals":
      return visualsText(brief);
    case "brief":
      return everythingText(brief, blocks);
  }
}
