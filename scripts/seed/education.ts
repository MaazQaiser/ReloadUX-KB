import type { PersonInput } from "@/schemas/person";
import { link, type SeedProject } from "./types";

/**
 * Three fully filled, fictional education projects, so a question like
 * "have we built any education platforms?" has real records to show: a
 * team, links, milestones, metrics, a testimonial and a client-safe summary.
 * They avoid words the eval set relies on (kids, learning, HR, legal, iOS)
 * so earlier answers stay the same.
 */

/** People in the team roles (SPEC.md decisions log, 2026-11-06). No emails, so none can leak into answers. */
export const TEAM_PEOPLE: PersonInput[] = [
  { name: "Usman Raza", slug: "usman-raza", roles: ["delivery_lead"] },
  { name: "Mehwish Khan", slug: "mehwish-khan", roles: ["product_manager", "delivery_lead"] },
  { name: "Rabia Anwar", slug: "rabia-anwar", roles: ["ux_researcher"] },
  { name: "Faisal Javed", slug: "faisal-javed", roles: ["front_end_developer"] },
  { name: "Hira Shah", slug: "hira-shah", roles: ["mobile_developer"] },
  { name: "Kamran Aziz", slug: "kamran-aziz", roles: ["back_end_developer"] },
  { name: "Nida Farooq", slug: "nida-farooq", roles: ["qa_engineer"] },
];

export const EDUCATION_PROJECTS: SeedProject[] = [
  {
    name: "Admitly",
    slug: "admitly",
    client_name: "Northgate University (fictional)",
    industry: "education",
    country: "United Kingdom",
    status: "delivered",
    product_types: ["web_app", "dashboard"],
    services: ["research", "ux_ui_design", "prototyping", "usability_testing", "front_end_code", "dev_handoff"],
    ai_features: ["none"],
    flows: ["signup", "onboarding", "dashboard", "messaging"],
    business_model: ["b2b2c"],
    personas: ["International applicant", "Admissions officer"],
    lead_designer: "sara-malik",
    designers: ["hamza-tariq"],
    account_manager: "zara-iqbal",
    team: [
      { person: "usman-raza", role: "delivery_lead" },
      { person: "mehwish-khan", role: "product_manager" },
      { person: "rabia-anwar", role: "ux_researcher" },
      { person: "faisal-javed", role: "front_end_developer" },
      { person: "kamran-aziz", role: "back_end_developer" },
      { person: "nida-farooq", role: "qa_engineer" },
    ],
    delivered_to: { name: "Priya Nair", role: "Director of Admissions" },
    start_date: new Date("2025-01-13"),
    delivery_date: new Date("2025-06-27"),
    duration_weeks: 24,
    milestones: [
      { name: "Discovery readout", date: new Date("2025-02-14") },
      { name: "Design sign-off", date: new Date("2025-04-18") },
      { name: "Launch", date: new Date("2025-06-27") },
    ],
    figma_files: [link("Applicant portal", "figma/admitly-portal"), link("Review dashboard", "figma/admitly-dashboard")],
    prototype_url: [link("Applicant prototype", "proto/admitly")],
    live_url: [link("Applicant portal", "live/admitly")],
    case_study_url: [link("Case study", "work/admitly")],
    drive_folder: [link("Project folder", "drive/admitly")],
    summary:
      "A university admissions platform where applicants track every step of their application and admissions officers review files in one dashboard.",
    challenge: "Applicants emailed the admissions office for status updates, and officers reviewed files across several spreadsheets.",
    what_we_did:
      "Interviewed applicants and admissions officers, designed the applicant portal and the review dashboard, built the front-end with the client's developers, and handed over a component library.",
    outcomes: "Status emails to the admissions office fell sharply, and officers now review a file in about half the time.",
    testimonial: "Our admissions team finally works from one screen. — Priya Nair, Director of Admissions",
    metrics: [
      { label: "fewer status emails", value: "62%" },
      { label: "less review time per file", value: "48%" },
      { label: "more applications completed", value: "21%" },
    ],
    public_summary:
      "An admissions platform for a UK university: an applicant portal with live status tracking and a review dashboard for admissions officers.",
  },
  {
    name: "Fluentry",
    slug: "fluentry",
    client_name: "Fluentry GmbH (fictional)",
    industry: "education",
    country: "Germany",
    status: "delivered",
    nda: true,
    product_types: ["cross_platform_app"],
    services: ["branding", "ux_ui_design", "prototyping", "usability_testing", "dev_handoff"],
    ai_features: ["none"],
    flows: ["onboarding", "settings", "messaging"],
    business_model: ["b2b2c"],
    personas: ["Employee practising for international meetings", "People team admin"],
    lead_designer: "hamza-tariq",
    designers: ["sara-malik"],
    account_manager: "omar-siddiqui",
    team: [
      { person: "usman-raza", role: "delivery_lead" },
      { person: "rabia-anwar", role: "ux_researcher" },
      { person: "hira-shah", role: "mobile_developer" },
      { person: "kamran-aziz", role: "back_end_developer" },
      { person: "nida-farooq", role: "qa_engineer" },
    ],
    delivered_to: { name: "Jonas Weber", role: "VP Product" },
    start_date: new Date("2025-07-07"),
    delivery_date: new Date("2025-12-12"),
    duration_weeks: 23,
    milestones: [
      { name: "Brand approved", date: new Date("2025-08-15") },
      { name: "Pilot launch", date: new Date("2025-10-24") },
      { name: "Delivery", date: new Date("2025-12-12") },
    ],
    figma_files: [link("Brand identity", "figma/fluentry-brand"), link("App design", "figma/fluentry-app")],
    prototype_url: [link("App prototype", "proto/fluentry")],
    live_url: [link("Product site", "live/fluentry")],
    case_study_url: [link("Case study", "work/fluentry")],
    drive_folder: [link("Project folder", "drive/fluentry")],
    summary:
      "A speaking-practice app for working adults, offered through their employers, that pairs people with tutors for short conversation sessions.",
    challenge: "Employees signed up but stopped after the first week, because sessions were hard to fit into a workday.",
    what_we_did:
      "Created the brand identity, designed the cross-platform app from onboarding to session scheduling, tested it with employees at two pilot companies, and handed off to the client's app team.",
    outcomes: "Week-four retention more than doubled during the pilot.",
    testimonial: "reloadux gave us a brand and an app our employees actually open. — Jonas Weber, VP Product",
    metrics: [
      { label: "higher week-four retention", value: "118%" },
      { label: "sessions per person each month", value: "6.4" },
    ],
    public_summary:
      "A speaking-practice app that employers offer their staff, with a new brand identity and a cross-platform app built around short sessions in the workday.",
  },
  {
    name: "Shiftready",
    slug: "shiftready",
    client_name: "Harbourline Logistics (fictional)",
    industry: "education",
    country: "United Arab Emirates",
    status: "delivered",
    product_types: ["dashboard"],
    services: ["ux_audit", "redesign", "ux_ui_design", "front_end_code"],
    ai_features: ["none"],
    flows: ["dashboard", "reporting", "settings"],
    business_model: ["b2b"],
    personas: ["Warehouse operations manager", "Shift supervisor"],
    lead_designer: "omar-siddiqui",
    account_manager: "zara-iqbal",
    team: [
      { person: "mehwish-khan", role: "delivery_lead" },
      { person: "faisal-javed", role: "front_end_developer" },
      { person: "nida-farooq", role: "qa_engineer" },
    ],
    delivered_to: { name: "Leila Haddad", role: "Head of Operations Training" },
    start_date: new Date("2026-02-02"),
    delivery_date: new Date("2026-05-22"),
    duration_weeks: 16,
    milestones: [
      { name: "Audit readout", date: new Date("2026-02-20") },
      { name: "Design sign-off", date: new Date("2026-04-03") },
    ],
    figma_files: [link("Dashboard", "figma/shiftready")],
    prototype_url: [link("Dashboard prototype", "proto/shiftready")],
    live_url: [link("Admin dashboard", "live/shiftready")],
    case_study_url: [link("Case study", "work/shiftready")],
    drive_folder: [link("Project folder", "drive/shiftready")],
    summary:
      "A training admin dashboard where operations managers assign safety certifications to warehouse staff and see who is due for renewal.",
    challenge: "Certification records lived in paper binders, so lapsed certificates were only found during site inspections.",
    what_we_did: "Reviewed the old tool with supervisors, redesigned the dashboard around renewals, and built the front-end with the client's engineers.",
    outcomes: "Lapsed certificates dropped to almost none within three months.",
    testimonial: "We stopped discovering lapsed certificates on inspection day. — Leila Haddad, Head of Operations Training",
    metrics: [
      { label: "fewer lapsed certificates", value: "91%" },
      { label: "to assign a certification", value: "2 min" },
    ],
    public_summary: "A training admin dashboard for a logistics company that tracks staff safety certifications and renewals.",
  },
];
