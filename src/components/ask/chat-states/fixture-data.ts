import type { AnswerBlock, BlockOf } from "@/schemas/answer-blocks";
import type { AnswerProject } from "@/schemas/answer";

/**
 * Example records for the chat states page, copied from the fictional seed
 * (scripts/seed) so every state shows realistic content. A test checks each
 * slug still exists in the seed.
 */

const link = (label: string, path: string) => ({ label, url: `https://example.com/${path}` });

export const PROJECTS = {
  shiftready: {
    slug: "shiftready",
    name: "Shiftready",
    industry: "education",
    product_types: ["dashboard"],
    why: "A training admin dashboard where operations managers assign safety certifications to warehouse staff and see who is due for renewal.",
    links: [link("Dashboard", "figma/shiftready"), link("Dashboard prototype", "proto/shiftready")],
    client_name: "Harbourline Logistics (fictional)",
    status: "delivered",
    year: 2026,
    nda: false,
    lead_designer: "Omar Siddiqui",
    source: "mock",
  },
  fluentry: {
    slug: "fluentry",
    name: "Fluentry",
    industry: "education",
    product_types: ["cross_platform_app"],
    why: "A speaking-practice app for working adults, offered through their employers, that pairs people with tutors for short conversation sessions.",
    links: [link("Brand identity", "figma/fluentry-brand"), link("App design", "figma/fluentry-app")],
    client_name: "Fluentry GmbH (fictional)",
    status: "delivered",
    year: 2025,
    nda: true,
    lead_designer: "Hamza Tariq",
    source: "mock",
  },
  admitly: {
    slug: "admitly",
    name: "Admitly",
    industry: "education",
    product_types: ["web_app", "dashboard"],
    why: "A university admissions platform where applicants track every step of their application and admissions officers review files in one dashboard.",
    links: [link("Applicant portal", "figma/admitly-portal"), link("Applicant prototype", "proto/admitly")],
    client_name: "Northgate University (fictional)",
    status: "delivered",
    year: 2025,
    nda: false,
    lead_designer: "Sara Malik",
    source: "mock",
  },
  learnloop: {
    slug: "learnloop",
    name: "Learnloop",
    industry: "education",
    product_types: ["web_app"],
    why: "A course platform where students search lessons in plain language. Design is in progress.",
    links: [],
    client_name: "Learnloop (fictional)",
    status: "ongoing",
    year: 2026,
    nda: false,
    lead_designer: "Ayesha Noor",
    source: "mock",
  },
  questline: {
    slug: "questline",
    name: "Questline",
    industry: "gaming",
    product_types: ["branding_only"],
    why: "Brand identity for an indie game studio: logo, type and colour system.",
    links: [],
    status: "delivered",
    year: 2024,
    nda: false,
    lead_designer: "Hamza Tariq",
    // Design review: one Notion-sourced card so both pills show on the chat-states page.
    source: "notion",
  },
} satisfies Record<string, AnswerProject>;

const admitly = { slug: "admitly", name: "Admitly" };

export const ADMITLY_BRIEF: BlockOf<"brief"> = {
  kind: "brief",
  ...admitly,
  client: "Northgate University (fictional)",
  meta: ["education", "delivered", "2025"],
  nda: false,
  client_safe: false,
  summary: PROJECTS.admitly.why,
  facts: [
    { label: "Type", value: "web app, dashboard" },
    { label: "Country", value: "United Kingdom" },
    { label: "Started", value: "13 Jan 2025" },
    { label: "Delivered", value: "27 Jun 2025" },
    { label: "Duration", value: "24 weeks" },
  ],
  metrics: [
    { label: "fewer status emails", value: "62%" },
    { label: "less review time per file", value: "48%" },
    { label: "more applications completed", value: "21%" },
  ],
  testimonial: "Our admissions team finally works from one screen. — Priya Nair, Director of Admissions",
};

export const ADMITLY_DETAIL: AnswerBlock[] = [
  {
    kind: "scope",
    ...admitly,
    groups: [
      { label: "Flows", values: ["signup", "onboarding", "dashboard", "messaging"] },
      { label: "Personas", values: ["International applicant", "Admissions officer"] },
    ],
    challenge: "Applicants emailed the admissions office for status updates, and officers reviewed files across several spreadsheets.",
  },
  {
    kind: "deliverables",
    ...admitly,
    groups: [
      // The tags open Admitly's own links: live app, Figma, Drive, prototype (lib/tag-links).
      {
        label: "What we made",
        values: [
          { label: "web app", link: { ...link("Applicant portal", "live/admitly"), kind: "Live" } },
          { label: "dashboard", link: { ...link("Review dashboard", "figma/admitly-dashboard"), kind: "Figma" } },
        ],
      },
      {
        label: "Services",
        values: [
          { label: "research", link: { ...link("Project folder", "drive/admitly"), kind: "Drive" } },
          { label: "UX/UI design", link: { ...link("Applicant portal", "figma/admitly-portal"), kind: "Figma" } },
          { label: "prototyping", link: { ...link("Applicant prototype", "proto/admitly"), kind: "Prototype" } },
          { label: "front-end code", link: { ...link("Applicant portal", "live/admitly"), kind: "Live" } },
        ],
      },
    ],
    what_we_did: "Interviewed applicants and admissions officers, designed the applicant portal and the review dashboard, and built the front-end with the client's developers.",
    outcomes: "Status emails fell sharply, and officers now review a file in about half the time.",
  },
  {
    kind: "team",
    ...admitly,
    members: [
      { role: "Lead designer", people: ["Sara Malik"] },
      { role: "Designers", people: ["Hamza Tariq"] },
      { role: "Account manager", people: ["Zara Iqbal"] },
      { role: "Delivery lead", people: ["Usman Raza"] },
      { role: "Front-end developer", people: ["Faisal Javed"] },
      { role: "QA engineer", people: ["Nida Farooq"] },
    ],
    client_contact: "Priya Nair, Director of Admissions",
  },
  {
    kind: "links",
    ...admitly,
    groups: [
      { group: "Figma", links: [link("Applicant portal", "figma/admitly-portal"), link("Review dashboard", "figma/admitly-dashboard")] },
      { group: "Live", links: [link("Applicant portal", "live/admitly")] },
    ],
  },
  { kind: "visuals", ...admitly, screens: [], total: 0 },
  { kind: "not_recorded", ...admitly, fields: ["visuals"], logged: true },
];

export const FLUENTRY_CLIENT_SAFE: BlockOf<"brief"> = {
  kind: "brief",
  slug: "fluentry",
  name: "Fluentry",
  client: null,
  meta: ["education", "delivered", "2025"],
  nda: true,
  client_safe: true,
  summary: "A speaking-practice app that employers offer their staff, with a new brand identity and a cross-platform app built around short sessions in the workday.",
  facts: [
    { label: "Type", value: "cross-platform app" },
    { label: "Duration", value: "23 weeks" },
  ],
  metrics: [],
  testimonial: null,
};

export const EDUCATION_LIST: AnswerBlock = {
  kind: "project_list",
  slugs: ["shiftready", "fluentry", "admitly", "learnloop"],
  total: 4,
  see_all: { label: "See all 4 in Projects", href: "/projects?industry=education" },
};

export const followUps = (...questions: string[]): AnswerBlock => ({ kind: "follow_ups", questions });

// Seeded screens, by their stored keys (scripts/seed/visuals.ts), so the page shows the real images once `pnpm db:seed` has run.
const seeded = (key: string) => `/api/files/projects/${key}.jpg`;

export const ONBOARDING_SCREENS: BlockOf<"screens"> = {
  kind: "screens",
  items: [
    {
      slug: "ledgerly",
      name: "Ledgerly",
      url: seeded("ledgerly/9e3edb6f-8252-5841-8428-23eb8bec5225"),
      caption: "AI onboarding: a short chat sets up accounts, a budget and savings goals",
      flow: "onboarding",
      nda: false,
    },
    {
      slug: "admitly",
      name: "Admitly",
      url: seeded("admitly/38bd3e8f-06ca-5d5a-88c4-5812d0e2f513"),
      caption: "Applicant portal: live status for every step of the application, from signup to offer",
      flow: "onboarding",
      nda: false,
    },
    {
      slug: "fluentry",
      name: "Fluentry",
      url: seeded("fluentry/cb4639af-e8b6-5251-8024-6096ede7982a"),
      caption: "Onboarding: choosing a speaking goal, fitting sessions into the workday and meeting a tutor",
      flow: "onboarding",
      nda: true,
    },
    {
      slug: "calmly-care",
      name: "Calmly Care",
      url: seeded("calmly-care/b1822868-21c1-5fd4-9b62-24b523b7c810"),
      caption: "Intake chat: the assistant asks about symptoms before booking a therapy session",
      flow: "onboarding",
      nda: true,
    },
  ],
  total: 4,
  see_all: { label: "See all onboarding screens in the visual library", href: "/projects/visuals?flow=onboarding" },
};
