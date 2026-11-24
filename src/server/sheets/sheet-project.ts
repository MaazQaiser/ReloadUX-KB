import "server-only";
import { guessLinkKind } from "@/lib/link-kind";
import { httpUrlSchema, type Link } from "@/schemas/common";
import type { SheetRecord } from "./workbook";

/** Tabs the import reads. "Mockups" and "Stats" only track portfolio progress. */
export const SHEET_TABS = {
  portfolio: { name: "2022-2026", headerRow: 2 },
  form: { name: "Form Responses 1", headerRow: 1 },
} as const;

/** Headers on the portfolio tab, as normalizeHeader() leaves them. */
export const PORTFOLIO_COLUMNS = {
  name: "Project Name",
  people: "Resource who worked on Project",
  // The account executive who sold and ran the account: the project's account manager.
  accountManager: "AE",
  projectType: "Project Type",
  industryPrimary: "Primary",
  industrySecondary: "Secondary",
  webApp: "Web App",
  mobile: "Mobile",
  website: "Website",
  branding: "Branding",
  researchBoard: "Research Board",
  figma: "Figma Project Link",
  modules: "Modules",
  overview: "Project Overview",
  challenge: "Problem Statement/Challenges",
  approach: "Our Approach",
  solution: "Solution",
  results: "Results",
  mockups: "Mockup Links",
  dribbble: "Dribble Links",
  caseStudyLive: "Case Study- Live on Web",
  textTestimonial: "Textual Testimonial",
} as const;

/** The same questions on the designers' form, worded differently. */
export const FORM_COLUMNS = {
  name: "Project Name",
  people: "Resource Name(s)",
  projectType: "Project type?",
  businessModel: "Business Model",
  industry: "Industry (Primary, Secondary)",
  webApp: "Web App",
  mobile: "Mobile",
  website: "Website",
  branding: "Branding",
  researchBoard: "Research Board (link)",
  modules: "What are the major modules of this project ?",
  overview: "Project Overview",
  challenge: "Problem Statement/Challenges",
  approach: "Our Approach (Process)",
  solution: "Solution",
  results: "Results",
} as const;

export interface SheetStory {
  overview?: string;
  challenge?: string;
  approach?: string;
  solution?: string;
  results?: string;
  testimonial?: string;
}

/** One project as the sheet describes it, with the form's answers filling what the tab leaves blank. */
export interface SheetProject {
  name: string;
  row: number;
  people: string[];
  /** The AE column, as written. */
  accountManager?: string;
  /** Plain facts for Claude when the project is new: type, industries, platforms, modules. */
  facts: Record<string, string>;
  story: SheetStory;
  links: { figma_files: Link[]; case_study_url: Link[]; drive_folder: Link[] };
}

// Words that describe the work, not a person ("Fatima / mobile app").
const NOT_A_PERSON = /\b(app|apps|mobile|web|website|team|design|dev)\b/i;
// Placeholders people typed instead of an answer.
const PLACEHOLDER = /^(done|n\/?a|na|tbd|tba|pending|none|no|yes|-+|\.+|x)$/i;
/** Shorter than this reads as a note to self ("done", "see deck"), not story text. */
const MIN_STORY_LENGTH = 25;

function text(record: SheetRecord | undefined, column: string): string | undefined {
  const value = record?.cells[column]?.text.trim();
  return value ? value : undefined;
}

function story(record: SheetRecord | undefined, column: string): string | undefined {
  const value = text(record, column);
  if (!value || PLACEHOLDER.test(value) || value.length < MIN_STORY_LENGTH) return undefined;
  return value;
}

function links(record: SheetRecord | undefined, column: string, label: string): Link[] {
  const urls = record?.cells[column]?.urls ?? [];
  return urls.flatMap((url) => {
    const parsed = httpUrlSchema.safeParse(url);
    return parsed.success ? [{ label, url: parsed.data }] : [];
  });
}

function uniqueLinks(list: Link[]): Link[] {
  const seen = new Set<string>();
  return list.filter((link) => !seen.has(link.url) && seen.add(link.url));
}

/**
 * Names in "Resource who worked on Project": "Shahamir ( Aqsa)", "Ahmadullah, Ahsan",
 * "Faizan (ahtisham) Rumaisa". Brackets name a second person, not a nickname.
 */
export function splitPeople(value: string | undefined): string[] {
  if (!value) return [];
  const names = value
    .split(/[,/&()\n+@]|\band\b/i)
    .map((name) => name.replace(/\s+/g, " ").trim())
    .filter((name) => name.length > 1 && !PLACEHOLDER.test(name) && !NOT_A_PERSON.test(name));
  return [...new Set(names)];
}

export function toSheetProject(portfolio: SheetRecord, form?: SheetRecord): SheetProject | null {
  const name = text(portfolio, PORTFOLIO_COLUMNS.name)?.replace(/\s+/g, " ");
  if (!name) return null;
  const pick = (portfolioColumn: string, formColumn: string) => story(portfolio, portfolioColumn) ?? story(form, formColumn);

  const facts: Record<string, string> = {};
  const fact = (label: string, value: string | undefined) => {
    if (value && !PLACEHOLDER.test(value)) facts[label] = value;
  };
  fact("Project type", text(portfolio, PORTFOLIO_COLUMNS.projectType) ?? text(form, FORM_COLUMNS.projectType));
  fact("Industry (primary)", text(portfolio, PORTFOLIO_COLUMNS.industryPrimary));
  fact("Industry (secondary)", text(portfolio, PORTFOLIO_COLUMNS.industrySecondary));
  fact("Industry (form)", text(form, FORM_COLUMNS.industry));
  fact("Business model", text(form, FORM_COLUMNS.businessModel));
  fact("Modules", text(portfolio, PORTFOLIO_COLUMNS.modules) ?? text(form, FORM_COLUMNS.modules));
  const platforms = (["webApp", "mobile", "website", "branding"] as const).filter((key) =>
    /^(yes|true)$/i.test(text(portfolio, PORTFOLIO_COLUMNS[key]) ?? text(form, FORM_COLUMNS[key]) ?? ""),
  );
  if (platforms.length > 0) facts["We built"] = platforms.map((key) => PORTFOLIO_COLUMNS[key]).join(", ");

  // Mockups mostly live in Figma; the odd Drive folder goes with Drive links.
  const mockups = links(portfolio, PORTFOLIO_COLUMNS.mockups, "Portfolio mockups");
  const inDrive = (link: Link) => guessLinkKind(link.url) === "Drive";

  return {
    name,
    row: portfolio.row,
    people: splitPeople(text(portfolio, PORTFOLIO_COLUMNS.people) ?? text(form, FORM_COLUMNS.people)),
    accountManager: splitPeople(text(portfolio, PORTFOLIO_COLUMNS.accountManager))[0],
    facts,
    story: {
      overview: pick(PORTFOLIO_COLUMNS.overview, FORM_COLUMNS.overview),
      challenge: pick(PORTFOLIO_COLUMNS.challenge, FORM_COLUMNS.challenge),
      approach: pick(PORTFOLIO_COLUMNS.approach, FORM_COLUMNS.approach),
      solution: pick(PORTFOLIO_COLUMNS.solution, FORM_COLUMNS.solution),
      results: pick(PORTFOLIO_COLUMNS.results, FORM_COLUMNS.results),
      testimonial: story(portfolio, PORTFOLIO_COLUMNS.textTestimonial),
    },
    links: {
      figma_files: uniqueLinks([...links(portfolio, PORTFOLIO_COLUMNS.figma, "Figma project"), ...mockups.filter((link) => !inDrive(link))]),
      case_study_url: uniqueLinks([
        ...links(portfolio, PORTFOLIO_COLUMNS.caseStudyLive, "Case study"),
        ...links(portfolio, PORTFOLIO_COLUMNS.dribbble, "Dribbble"),
      ]),
      drive_folder: uniqueLinks([
        ...links(portfolio, PORTFOLIO_COLUMNS.researchBoard, "Research board"),
        ...links(form, FORM_COLUMNS.researchBoard, "Research board"),
        ...mockups.filter(inDrive),
      ]),
    },
  };
}

/** True when the row has nothing beyond a name (section headings like "Others", or rows never filled in). */
export function isEmptyProject(project: SheetProject): boolean {
  const { links: found } = project;
  return (
    Object.values(project.story).every((value) => !value) &&
    found.figma_files.length + found.case_study_url.length + found.drive_folder.length === 0 &&
    Object.keys(project.facts).length === 0
  );
}
