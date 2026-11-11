import { listPhrase } from "@/lib/list-phrase";
import { tagLabel, type TagCatalog } from "@/lib/tag-catalog";
import type { BlockOf } from "@/schemas/answer-blocks";
import type { Flow } from "@/schemas/tags";
import { meets, wordPattern, type Criterion, type LibraryEntry } from "./match";
import type { Reply } from "./reply";
import { criteriaPhrase, listFollowUps, questionPhrase } from "./text";

/**
 * Screens as an answer: "show me onboarding screens from healthcare apps"
 * gets the screens themselves, labelled by project, not a list of projects
 * (SPEC question type "lists and visuals"). Every screen is a stored visual.
 */

/** A screenshot from the visual library, as searchLibrary returns it. */
export interface LibraryScreen {
  url: string;
  caption?: string;
  flow?: Flow;
  figma_link?: string;
  is_cover: boolean;
  project: { slug: string; name: string };
}

/** As many as fit three rows of three; the visual library has the rest. */
export const SCREEN_LIMIT = 9;

type TagCriterion = Extract<Criterion, { kind: "tag" }>;
const isFlow = (criterion: Criterion): criterion is TagCriterion => criterion.kind === "tag" && criterion.list === "flows";

/**
 * The screens that answer the question: from projects that meet every
 * criterion, with a flow matched on the screen's own flow tag and a loose
 * word allowed to match the caption. A project whose screens carry no flow
 * tags at all stands in with its own flows; once any screen is tagged, the
 * untagged ones aren't assumed to be that flow. Newest projects first, each
 * project's cover first.
 */
export function matchScreens(screens: readonly LibraryScreen[], library: readonly LibraryEntry[], criteria: readonly Criterion[]): LibraryScreen[] {
  const bySlug = new Map(library.map((entry) => [entry.project.slug, entry]));
  const flows = criteria.filter(isFlow);
  const rest = criteria.filter((criterion) => !isFlow(criterion));
  const delivered = (slug: string) => bySlug.get(slug)?.project.delivery_date?.getTime() ?? 0;
  const tagged = new Set(screens.filter((screen) => screen.flow).map((screen) => screen.project.slug));

  return screens
    .filter((screen) => {
      const entry = bySlug.get(screen.project.slug);
      if (!entry) return false;
      const caption = (screen.caption ?? "").toLowerCase();
      const flowOk = flows.every((criterion) =>
        screen.flow ? criterion.keys.includes(screen.flow) : !tagged.has(screen.project.slug) && meets(entry, criterion),
      );
      const restOk = rest.every((criterion) => meets(entry, criterion) || (criterion.kind === "word" && wordPattern(criterion.word).test(caption)));
      return flowOk && restOk;
    })
    .sort((a, b) => delivered(b.project.slug) - delivered(a.project.slug) || Number(b.is_cover) - Number(a.is_cover));
}

/** "onboarding screens from healthcare projects", "screens from education projects", "onboarding screens". */
function screensPhrase(criteria: readonly Criterion[], count: number): string {
  const flows = criteria.filter(isFlow).map((criterion) => criterion.label);
  const rest = criteria.filter((criterion) => !isFlow(criterion));
  const noun = count === 1 ? "screen" : "screens";
  return [...flows, noun, ...(rest.length > 0 ? [`from ${criteriaPhrase(rest)}`] : [])].join(" ");
}

function seeAll(criteria: readonly Criterion[]): BlockOf<"screens">["see_all"] {
  const flows = criteria.filter(isFlow);
  const key = flows.length === 1 ? flows[0]?.keys[0] : undefined;
  if (flows.length === 1 && flows[0]?.keys.length === 1 && key) {
    return { label: `See all ${flows[0].label} screens in the visual library`, href: `/projects/visuals?flow=${encodeURIComponent(key)}` };
  }
  return { label: "Open the visual library", href: "/projects/visuals" };
}

/** The reply for a screens question: the grid, who it's from, an NDA note, and where to go next. */
export function screensReply(
  matches: readonly LibraryScreen[],
  { criteria, terms }: { criteria: readonly Criterion[]; terms: readonly string[] },
  library: readonly LibraryEntry[],
  catalog: TagCatalog,
): Reply {
  if (matches.length === 0) {
    const projectsQuestion = criteria.length > 0 ? `Have we built any ${questionPhrase(criteria)}?` : null;
    return {
      verdict: null,
      cards: [],
      records: [],
      blocks: [
        { kind: "search_scope", terms: terms.slice(0, 8), checked: library.length },
        ...(projectsQuestion ? [{ kind: "follow_ups" as const, questions: [projectsQuestion, "Show me onboarding screens"] }] : []),
      ],
      text: `**No ${screensPhrase(criteria, 2)} yet.** The projects may match even though no screens are uploaded.`,
    };
  }

  const nda = new Set(library.filter((entry) => entry.project.nda).map((entry) => entry.project.slug));
  const shown = matches.slice(0, SCREEN_LIMIT);
  // Every project with a matching screen, including those past the grid, so the count and the names agree.
  const projects = [...new Map(matches.map((screen) => [screen.project.slug, screen.project])).values()];
  const underNda = projects.filter((project) => nda.has(project.slug)).map((project) => project.name);
  const one = underNda.length === 1;
  const ndaNote = underNda.length > 0 ? `**Worth knowing.** ${listPhrase(underNda)} ${one ? "is" : "are"} under NDA, so keep ${one ? "its" : "their"} screens inside the team.` : null;
  const names = listPhrase(projects.map((project) => project.name));
  const phrase = screensPhrase(criteria, matches.length);

  return {
    verdict: null,
    cards: [],
    records: projects,
    blocks: [
      {
        kind: "screens",
        items: shown.map((screen) => ({
          url: screen.url,
          slug: screen.project.slug,
          name: screen.project.name,
          nda: nda.has(screen.project.slug),
          ...(screen.caption && { caption: screen.caption }),
          ...(screen.flow && { flow: tagLabel(catalog.flows, screen.flow) }),
          ...(screen.figma_link && { figma_link: screen.figma_link }),
        })),
        total: matches.length,
        see_all: seeAll(criteria),
      },
      { kind: "follow_ups", questions: listFollowUps(projects.map((project) => project.name)) },
    ],
    // "…screens from education projects: Fluentry and Admitly", but "…onboarding screens, from Fluentry and Admitly".
    text: [`**${matches.length} ${phrase}**${phrase.includes(" from ") ? ":" : ", from"} ${names}.`, ndaNote, "Click any screen to see it full size."]
      .filter(Boolean)
      .join("\n\n"),
  };
}
