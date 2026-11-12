import "server-only";
import type { AnswerProject, AskEvent, AskHistoryTurn } from "@/schemas/answer";
import type { Project } from "@/schemas/project";
import type { User } from "@/schemas/user";
import { buildAnswerCards } from "@/server/agent/answer";
import { logger } from "@/server/logger";
import { insertConversation } from "@/server/repositories/conversations";
import { findPeopleByIds } from "@/server/repositories/people";
import { listAllVisibleProjects, listNotionDraftProjects } from "@/server/repositories/projects";
import { getProjectBrief } from "@/server/services/project-brief";
import { getTagCatalog } from "@/server/services/tags";
import { searchLibrary } from "@/server/services/visuals";
import { findNamedProjects, type LibraryEntry } from "./match";
import { choicesReply, focusReply, routeQuestion, searchReply, unavailableNotionReply, type Reply } from "./reply";
import { matchScreens, screensReply } from "./screens";

const log = logger.child({ module: "preview" });

/**
 * Each status line stays up at least this long, so a fast answer still reads
 * as "searching, then found" rather than a flash. It's a floor, not added time.
 */
export const PREVIEW_STATUS_MIN_MS = 300;

export interface PreviewOptions {
  signal?: AbortSignal;
  history?: readonly AskHistoryTurn[];
  /** Tests pass 0. */
  statusMinMs?: number;
  /** The saved chat this turn belongs to, logged with the answer so the chat reopens as it was. */
  chatId?: string;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function pacer(minMs: number) {
  let shownAt = Date.now();
  return async () => {
    const wait = minMs - (Date.now() - shownAt);
    if (wait > 0) await pause(wait);
    shownAt = Date.now();
  };
}

function peopleIds(project: Project): string[] {
  return [project.lead_designer, ...project.designers, ...(project.account_manager ? [project.account_manager] : []), ...project.team.map((member) => member.person)];
}

/** Every visible project with the names of everyone on it. Hundreds of rows at most, so one read is fine. */
async function loadLibrary(): Promise<LibraryEntry[]> {
  const projects = await listAllVisibleProjects();
  const people = new Map((await findPeopleByIds([...new Set(projects.flatMap(peopleIds))])).map((person) => [person.id, person]));
  return projects.map((project) => {
    const lead = people.get(project.lead_designer);
    return {
      project,
      people: [...new Set(peopleIds(project).flatMap((id) => people.get(id)?.name ?? []))],
      lead: lead?.name,
      ...(lead && !lead.active && { leadLeft: true }),
    };
  });
}

/** Cards keep the reply's order; a failed cover lookup costs the thumbnails, never the answer. */
async function cardsFor(reply: Reply, turnId: string): Promise<AnswerProject[]> {
  if (reply.cards.length === 0) return [];
  try {
    return (await buildAnswerCards({ projects: reply.cards })).projects;
  } catch (error) {
    log.warn("card lookup failed; answering without cards", { turnId, error });
    return [];
  }
}

/**
 * The preview answer, used until Claude is connected: it reads the question
 * with fixed rules and answers from the real records, with the same events
 * as the agent. Every fact comes from the database.
 */
export async function* streamPreviewAnswer(
  question: string,
  user: User,
  { signal, history = [], statusMinMs = PREVIEW_STATUS_MIN_MS, chatId }: PreviewOptions = {},
): AsyncGenerator<AskEvent> {
  const turnId = crypto.randomUUID();
  const startedAt = Date.now();
  const next = pacer(statusMinMs);
  log.info("ask turn started", { turnId, userId: user.id, preview: true });

  yield { type: "status", label: "Reading the question" };
  const [library, catalog, notionDrafts] = await Promise.all([loadLibrary(), getTagCatalog(), listNotionDraftProjects()]);
  const route = routeQuestion(question, history, library, catalog);

  let reply: Reply;
  if (route.kind === "focus") {
    await next();
    yield { type: "status", label: `Opening ${route.entry.project.name}` };
    const brief = await getProjectBrief(route.entry.project.slug);
    reply = brief ? focusReply(brief, route.sections) : choicesReply([route.entry], "brief");
  } else if (route.kind === "choices") {
    reply = choicesReply(route.entries, route.section);
  } else if (route.kind === "screens") {
    await next();
    yield { type: "status", label: "Searching the visual library" };
    reply = screensReply(matchScreens(await searchLibrary({}), library, route.criteria), route, library, catalog);
  } else {
    // Named in the question, present as a Notion draft, but not yet approved into Ask.
    const unavailable = findNamedProjects(
      question,
      notionDrafts.map((project) => ({ project, people: [] })),
    );
    if (unavailable[0] && findNamedProjects(question, library).length === 0) {
      reply = unavailableNotionReply(unavailable[0].project.name);
    } else {
      await next();
      yield { type: "status", label: `Searching ${library.length} projects` };
      reply = searchReply(route, library, catalog);
    }
  }

  const projects = await cardsFor(reply, turnId);
  await next();
  if (signal?.aborted) return;

  const records = projects.length > 0 ? projects.map(({ slug, name }) => ({ slug, name })) : reply.records;
  // Cards only refer to slugs we could build; drop list blocks whose projects all failed to load.
  const shown = new Set(projects.map((project) => project.slug));
  const blocks = reply.blocks.filter((block) => block.kind !== "project_list" || block.slugs.some((slug) => shown.has(slug)));
  // Logged before the reply ends so feedback on this turn always finds it; with a chat, so is what it showed.
  await insertConversation({
    turn_id: turnId,
    user_id: user.id,
    question,
    verdict: reply.verdict,
    project_slugs: records.map((record) => record.slug),
    tools_called: [],
    latency_ms: Date.now() - startedAt,
    preview: true,
    ...(chatId && {
      chat_id: chatId,
      answer: { verdict: reply.verdict, ...(reply.criteria && { criteria: reply.criteria }), projects, records, blocks, text: reply.text },
    }),
    created_at: new Date(startedAt),
  });

  yield { type: "answer", verdict: reply.verdict, projects, records, ...(reply.criteria && { criteria: reply.criteria }) };
  if (blocks.length > 0) yield { type: "blocks", blocks };
  // Pulse: text appears at once, with no typing effect.
  yield { type: "text", delta: reply.text };
  yield { type: "done", turn_id: turnId, preview: true };
}
