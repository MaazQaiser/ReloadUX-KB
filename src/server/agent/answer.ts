import "server-only";
import { z } from "zod";
import { ANSWER_VERDICT, PROJECT_STATUS } from "@/lib/constants";
import { formatYear } from "@/lib/format";
import { escapeRegExp } from "@/lib/regex";
import type { AnswerProject, AnswerRecord } from "@/schemas/answer";
import { slugSchema } from "@/schemas/common";
import { AI_CONFIG } from "@/server/ai/config";
import { findPeopleByIds } from "@/server/repositories/people";
import { findVisibleProjectsBySlugs } from "@/server/repositories/projects";
import { getCoverUrls } from "@/server/services/visuals";

/** The final answer the agent hands over through the submit_answer tool. */
export const submittedAnswerSchema = z.object({
  verdict: z.enum(ANSWER_VERDICT.keys).nullable().describe('"yes", "partly" or "no" for "have we done X?" questions; null otherwise.'),
  projects: z
    .array(
      z.object({
        slug: slugSchema.describe("Exactly as a tool returned it."),
        why: z.string().trim().min(3).max(200).describe("One line: why this project fits, or for a closest match, how it differs."),
      }),
    )
    .max(AI_CONFIG.search.topK)
    .describe("The projects the answer relies on, best first."),
  answer: z.string().trim().min(1).max(4000).describe("The reply the person reads: a bold headline, then up to three short labelled lines, as the instructions describe."),
});

export type SubmittedAnswer = z.infer<typeof submittedAnswerSchema>;

export const SUBMIT_ANSWER_TOOL = {
  name: "submit_answer",
  description:
    "Finish the turn with your answer. Call it exactly once, after you have the facts you need. Only cite projects that a tool returned in this conversation.",
  input: submittedAnswerSchema,
} as const;

export type GuardResult = { ok: true } | { ok: false; problems: string[] };

/**
 * The fact guard (SPEC answer rule 2): every cited project must have come
 * from a tool, and the text mustn't name a project, a person from the library
 * or a link that no tool returned. Known names come from the library, so a
 * made-up project can't slip through as one we haven't heard of either: it
 * simply has no card. Dates and numbers still rest on the prompt.
 */
export function checkAnswer(
  answer: SubmittedAnswer,
  seen: { slugs: ReadonlySet<string>; text: string },
  known: { library: readonly { slug: string; name: string }[]; people: readonly string[] },
): GuardResult {
  const problems: string[] = [];
  const cited = answer.projects.map((project) => project.slug);

  const unknown = cited.filter((slug) => !seen.slugs.has(slug));
  if (unknown.length > 0) problems.push(`These projects weren't returned by any tool: ${unknown.join(", ")}. Look them up first or leave them out.`);
  if (new Set(cited).size !== cited.length) problems.push("A project is cited twice.");

  const named = known.library.filter(({ slug, name }) => !seen.slugs.has(slug) && nameMentioned(name, answer.answer));
  if (named.length > 0) problems.push(`The answer names ${named.map(({ name }) => name).join(", ")}, which no tool returned. Look them up first or leave them out.`);

  const seenText = seen.text.toLowerCase();
  const people = known.people.filter((name) => name.length >= MIN_GUARDED_NAME && nameMentioned(name, answer.answer) && !seenText.includes(name.toLowerCase()));
  if (people.length > 0) problems.push(`The answer names ${people.join(", ")}, but no tool returned them for this question. Check with get_project or leave them out.`);

  const links = linksIn(answer.answer).filter((url) => !seen.text.includes(url));
  if (links.length > 0) problems.push(`These links didn't come from a tool: ${links.join(", ")}. Use only links a tool returned, exactly as written.`);

  return problems.length === 0 ? { ok: true } : { ok: false, problems };
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Why an answer is too long to accept as it stands, or null. The loop asks for
 * a shorter one only once: a long list of names can't always fit, and a long
 * answer is better than none.
 */
export function lengthProblem(answer: Pick<SubmittedAnswer, "answer">): string | null {
  const words = wordCount(answer.answer);
  const limit = AI_CONFIG.agent.maxAnswerWords;
  if (words <= limit) return null;
  return `The answer is ${words} words; keep it under ${limit}. Cut it to the point: a bold headline and at most three short labelled lines. The cards already show each project's details.`;
}

// Short names ("Ali") turn up inside ordinary words and other names; the guard only watches longer ones.
const MIN_GUARDED_NAME = 4;

/** Web addresses in answer text, without the punctuation that ends a sentence around them. */
export function linksIn(text: string): string[] {
  return [...new Set((text.match(/https?:\/\/[^\s<>"')\]]+/g) ?? []).map((url) => url.replace(/[.,;:!?]+$/, "")))];
}

const CARD_LINKS = 3;

/**
 * Answer cards built from the database, never from the model's text, so
 * names, tags, people and links are real. Order follows the answer.
 */
export async function buildAnswerCards(
  answer: Pick<SubmittedAnswer, "projects">,
): Promise<{ projects: AnswerProject[]; records: AnswerRecord[] }> {
  const slugs = answer.projects.map((project) => project.slug);
  const [projects, covers] = await Promise.all([findVisibleProjectsBySlugs(slugs), getCoverUrls(slugs)]);
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const leads = new Map((await findPeopleByIds([...new Set(projects.map((project) => project.lead_designer))])).map((person) => [person.id, person]));

  const cards = answer.projects.flatMap(({ slug, why }): AnswerProject[] => {
    const project = bySlug.get(slug);
    if (!project) return [];
    const cover = covers.get(slug);
    const lead = leads.get(project.lead_designer);
    const yearDate = project.delivery_date ?? project.start_date;
    return [
      {
        slug,
        name: project.name,
        industry: project.industry,
        product_types: project.product_types,
        why,
        links: [...project.figma_files, ...project.prototype_url, ...project.live_url].slice(0, CARD_LINKS),
        ...(cover && { cover_url: cover }),
        ...(project.client_name && { client_name: project.client_name }),
        status: PROJECT_STATUS.labels[project.status],
        ...(yearDate && { year: formatYear(yearDate) }),
        nda: project.nda,
        ...(lead && { lead_designer: lead.active ? lead.name : `${lead.name} (former)` }),
        // Same card shape for mock and Notion; UI stays one Ask layout.
        source: project.source,
      },
    ];
  });
  return { projects: cards, records: cards.map(({ slug, name }) => ({ slug, name })) };
}

/**
 * Whether the answer names a project or person, written as the record writes
 * it. Case counts and a hyphen joins words, so a project called "Safe" isn't
 * found in "client-safe summary" or "safe to share".
 */
export function nameMentioned(name: string, text: string): boolean {
  return new RegExp(`(^|[^\\w-])${escapeRegExp(name)}([^\\w-]|$)`).test(text);
}
