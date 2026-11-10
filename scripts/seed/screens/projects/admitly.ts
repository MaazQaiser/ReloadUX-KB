import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Admitly",
  mark: "arch",
  primary: "#7D1D3F",
  onPrimary: "#FFFFFF",
  accent: "#E2B55A",
  ink: "#24171D",
  muted: "#76686E",
  canvas: "#F8F5F2",
  surface: "#FFFFFF",
  line: "#EAE3DF",
  sidebar: { bg: "#FFFFFF", ink: "#24171D", activeBg: "#F6E9EE", activeInk: "#7D1D3F" },
  font: 'Seravek, "Avenir Next", system-ui, sans-serif',
  display: 'Optima, Seravek, sans-serif',
  radius: 12,
};

const officerNav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Overview" },
    { icon: "file", label: "Applications" },
    { icon: "inbox", label: "Review queue", count: 23 },
    { icon: "chat", label: "Messages", count: 8 },
    { icon: "award", label: "Offers" },
    { icon: "chart", label: "Reports" },
    { icon: "settings", label: "Settings" },
  ],
  active,
  workspace: "Northgate University",
  user: { name: "Tom Hadley", role: "Admissions officer" },
  search: "Search applicants, programmes and messages",
});

const applicantNav: NavSpec = {
  items: [
    { icon: "home", label: "Home" },
    { icon: "file", label: "My application" },
    { icon: "folder", label: "Documents" },
    { icon: "chat", label: "Messages", count: 1 },
    { icon: "award", label: "Offers" },
    { icon: "book", label: "Help" },
  ],
  active: "My application",
  workspace: "Northgate University",
  user: { name: "Lucía Fernández", role: "Applicant" },
  search: "Search help articles",
};

export const admitly: ProjectScreens = {
  slug: "admitly",
  brand,
  screens: [
    {
      caption: "Admissions dashboard: applications by stage and the officer's review queue",
      flow: "dashboard",
      spec: {
        template: "dashboard",
        nav: officerNav("Overview"),
        title: "Autumn 2025 intake",
        subtitle: "Undergraduate · 1,284 applications so far",
        actions: ["Export", "Start reviewing"],
        kpis: [
          { label: "Applications", value: "1,284", delta: "+21% vs last year", icon: "file", spark: [620, 740, 810, 920, 1010, 1120, 1210, 1284] },
          { label: "Waiting for review", value: "212", delta: "23 assigned to you", tone: "warn", icon: "inbox" },
          { label: "Offers made", value: "486", delta: "38% of decisions", tone: "info", icon: "award" },
          { label: "Review time per file", value: "11 min", delta: "−48% vs last cycle", icon: "clock" },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Applications by stage",
            subtitle: "Top programmes this cycle",
            kind: "stacked",
            labels: ["Computer Science", "Business", "Economics", "Engineering", "Psychology", "Medicine"],
            series: [
              { name: "Submitted", values: [92, 78, 54, 66, 48, 61] },
              { name: "In review", values: [48, 37, 30, 41, 26, 30], color: "#E2B55A" },
              { name: "Offer", values: [74, 61, 39, 44, 33, 22], color: "#C98DA3" },
            ],
            ranges: ["This week", "Cycle"],
          },
        },
        side: {
          kind: "list",
          title: "Your review queue",
          action: "Open queue",
          items: [
            { avatar: "Lucía Fernández", title: "Lucía Fernández", sub: "BSc Computer Science · Spain", badge: { label: "Ready", tone: "good" } },
            { avatar: "Kwame Mensah", title: "Kwame Mensah", sub: "BSc Economics · Ghana", badge: { label: "Reference missing", tone: "warn" } },
            { avatar: "Mei Lin Tan", title: "Mei Lin Tan", sub: "BA Business · Malaysia", badge: { label: "Ready", tone: "good" } },
            { avatar: "Arjun Mehta", title: "Arjun Mehta", sub: "MEng Engineering · India", badge: { label: "Interview", tone: "info" } },
            { avatar: "Sofia Rossi", title: "Sofia Rossi", sub: "BSc Psychology · Italy", badge: { label: "Ready", tone: "good" } },
          ],
        },
        bottom: [
          {
            kind: "bars",
            title: "Applicants by region",
            items: [
              { label: "Europe", value: 412, display: "412" },
              { label: "South Asia", value: 318, display: "318" },
              { label: "East Asia", value: 241, display: "241" },
            ],
          },
          {
            kind: "list",
            title: "Messages waiting",
            action: "Inbox",
            items: [
              { avatar: "Kwame Mensah", title: "Kwame Mensah", sub: "My referee says she sent the letter on Monday.", right: "9:12" },
              { avatar: "Lucía Fernández", title: "Lucía Fernández", sub: "When will I hear back about Computer Science?", right: "8:40" },
            ],
          },
        ],
      },
    },
    {
      caption: "Applicant portal: live status for every step of the application, from signup to offer",
      flow: "onboarding",
      spec: {
        template: "detail",
        chrome: { kind: "app", nav: applicantNav },
        breadcrumb: ["My application", "BSc Computer Science"],
        title: "BSc Computer Science",
        subtitle: "Starts September 2025 · Application NU-25-04817",
        badge: { label: "In review", tone: "info" },
        actions: ["Message admissions", "Upload a document"],
        main: [
          {
            kind: "steps",
            title: "Your application",
            steps: [
              { label: "Account created", meta: "12 January", state: "done" },
              { label: "Application submitted", meta: "28 January", state: "done" },
              { label: "Documents checked", meta: "All 4 documents received · 3 February", state: "done" },
              { label: "Academic review", meta: "With the Computer Science team · usually 2–3 weeks", state: "current" },
              { label: "Decision", meta: "We'll email you and show it here", state: "todo" },
              { label: "Accept your offer", meta: "Then book accommodation", state: "todo" },
            ],
          },
          {
            kind: "files",
            title: "Documents",
            files: [
              { name: "School transcript", meta: "PDF · checked 3 February", badge: { label: "Verified", tone: "good" } },
              { name: "Personal statement", meta: "PDF · checked 3 February", badge: { label: "Verified", tone: "good" } },
            ],
          },
        ],
        aside: [
          {
            kind: "callout",
            icon: "clock",
            title: "What happens next",
            body: "Most Computer Science decisions arrive within three weeks of review starting. You don't need to do anything right now.",
            action: "Read the FAQ",
          },
          {
            kind: "fields",
            title: "Your details",
            fields: [
              { label: "Programme", value: "BSc Computer Science" },
              { label: "Entry", value: "September 2025" },
              { label: "Fee status", value: "International" },
              { label: "Your contact", value: "Tom Hadley" },
            ],
          },
          {
            kind: "list",
            title: "Key dates",
            items: [
              { icon: "calendar", title: "Decision expected", sub: "By 7 March" },
              { icon: "calendar", title: "Reply to offers by", sub: "1 May" },
            ],
          },
        ],
      },
    },
    {
      caption: "Admissions messages: officers answer applicants in one thread beside their file",
      flow: "messaging",
      spec: {
        template: "inbox",
        nav: officerNav("Messages"),
        title: "Messages",
        filters: ["All", "Unread", "Assigned to me"],
        threads: [
          { name: "Kwame Mensah", preview: "My referee says she sent the letter on Monday.", time: "9:12", unread: true, badge: { label: "Reference missing", tone: "warn" } },
          { name: "Lucía Fernández", preview: "When will I hear back about Computer Science?", time: "8:40", unread: true },
          { name: "Mei Lin Tan", preview: "Thank you, I've uploaded my passport scan.", time: "Yesterday" },
          { name: "Arjun Mehta", preview: "Is the interview online or on campus?", time: "Yesterday", badge: { label: "Interview", tone: "info" } },
          { name: "Sofia Rossi", preview: "Can I change my second choice programme?", time: "Mon" },
          { name: "Daniel Okoro", preview: "I'd like to defer my offer to next year.", time: "Mon" },
        ],
        active: 0,
        thread: {
          name: "Kwame Mensah",
          sub: "BSc Economics · Application NU-25-03391",
          badge: { label: "Reference missing", tone: "warn" },
          messages: [
            { from: "them", author: "Kwame Mensah", text: "Hello, my referee Dr. Asante says she emailed my reference on Monday. Has it arrived?", time: "9:12 AM" },
            { from: "us", author: "Tom Hadley", text: "Thanks Kwame. I can't see it yet. Could she upload it with the referee link instead? I've just sent her a new one.", time: "9:20 AM" },
            { from: "them", author: "Kwame Mensah", text: "Thank you, she's uploading it now.", time: "9:31 AM" },
          ],
          reply: "Write a reply to Kwame",
          suggestions: ["Confirm the reference arrived", "Share the referee help page"],
        },
        aside: [
          {
            kind: "fields",
            title: "Applicant",
            fields: [
              { label: "Programme", value: "BSc Economics" },
              { label: "Country", value: "Ghana" },
              { label: "Submitted", value: "2 February" },
              { label: "Officer", value: "Tom Hadley" },
            ],
          },
          {
            kind: "steps",
            title: "Application",
            steps: [
              { label: "Submitted", meta: "2 February", state: "done" },
              { label: "Documents", meta: "Reference missing", state: "current" },
              { label: "Academic review", meta: "Starts when complete", state: "todo" },
            ],
          },
        ],
      },
    },
  ],
};
