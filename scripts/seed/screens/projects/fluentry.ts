import type { Brand, Phone, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Fluentry",
  mark: "bubble",
  primary: "#5B2A86",
  onPrimary: "#FFFFFF",
  accent: "#FF8A3D",
  ink: "#22152F",
  muted: "#73687F",
  canvas: "#FBF7F4",
  surface: "#FFFFFF",
  line: "#EEE6EC",
  sidebar: { bg: "#FFFFFF", ink: "#22152F", activeBg: "#F1E9F7", activeInk: "#5B2A86" },
  font: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  display: '"Avenir Next", system-ui, sans-serif',
  radius: 18,
};

const home: Phone = {
  label: "Home",
  blocks: [
    { kind: "greeting", hello: "Good morning", name: "Lena Fischer" },
    { kind: "hero", label: "Next session · today", value: "12:30", sub: "Leading meetings · with Daniel", chips: ["15 min", "Video"] },
    { kind: "section", title: "This month", action: "Progress" },
    {
      kind: "rows",
      items: [
        { icon: "chat", title: "6 sessions", sub: "2 more than last month" },
        { icon: "trend", title: "Speaking time up 27%", sub: "Over four weeks" },
      ],
    },
  ],
  tabbar: { items: ["home", "calendar", "chat", "user"], active: 0 },
};

export const fluentry: ProjectScreens = {
  slug: "fluentry",
  brand,
  screens: [
    {
      caption: "Onboarding: choosing a speaking goal, fitting sessions into the workday and meeting a tutor",
      flow: "onboarding",
      spec: {
        template: "mobile",
        backdrop: "linear-gradient(150deg,#4A206F 0%,#7A3486 55%,#FF8A3D 140%)",
        headline: { eyebrow: "Onboarding", title: "Speaking practice that fits between meetings", ink: "#FFFFFF" },
        phones: [
          {
            label: "Your goal",
            blocks: [
              { kind: "progress", step: 1, total: 4 },
              { kind: "title", eyebrow: "Welcome, Lena", title: "What do you want to get better at?", body: "Pick one. You can change it later." },
              {
                kind: "options",
                items: [
                  { icon: "users", title: "Leading meetings", sub: "Run one with confidence", selected: true },
                  { icon: "briefcase", title: "Presenting to clients", sub: "Pitches, demos and questions" },
                  { icon: "chat", title: "Small talk", sub: "Coffee breaks and team dinners" },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Continue" }],
          },
          {
            label: "Your rhythm",
            blocks: [
              { kind: "progress", step: 2, total: 4 },
              { kind: "title", title: "When can you practise?", body: "Sessions are 15 minutes. We suggest times from your calendar." },
              {
                kind: "days",
                items: [
                  { day: "Mon", date: "3" },
                  { day: "Tue", date: "4" },
                  { day: "Wed", date: "5" },
                  { day: "Thu", date: "6" },
                  { day: "Fri", date: "7" },
                ],
                active: 1,
              },
              { kind: "slots", items: ["8:45", "12:30", "16:15"], active: 1 },
              {
                kind: "toggles",
                items: [
                  { title: "Use my work calendar", sub: "Free and busy only, never meeting details", on: true },
                  { title: "Remind me 10 minutes before", sub: "Push and email", on: true },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Continue" }],
          },
          {
            label: "Meet your tutor",
            blocks: [
              { kind: "header", title: "Your first session", back: true },
              { kind: "profile", name: "Daniel Moreau", role: "Business English tutor · Lyon", meta: "4.9 · 1,320 sessions", tags: ["Meetings", "Tech teams", "Patient"] },
              {
                kind: "rows",
                items: [
                  { icon: "calendar", title: "Tue 4 Nov · 12:30", sub: "15 minutes · video", right: "Change" },
                  { icon: "flag", title: "Leading meetings", sub: "Today: opening a meeting" },
                ],
              },
              { kind: "bubbles", messages: [{ from: "bot", text: "Hi Lena! Bring an agenda from a real meeting this week and we'll practise opening it together." }] },
            ],
            footer: [{ kind: "cta", label: "Confirm session" }],
          },
        ],
      },
    },
    {
      caption: "Between sessions: tutor chat, session notes and availability settings",
      flow: "messaging",
      spec: {
        template: "mobile",
        backdrop: "linear-gradient(160deg,#F3EAF8 0%,#FFF0E4 100%)",
        headline: { eyebrow: "Between sessions", title: "Feedback that brings people back next week", ink: "#22152F" },
        phones: [
          {
            label: "Tutor chat",
            blocks: [
              { kind: "header", title: "Daniel Moreau", sub: "Usually replies within an hour", back: true, action: "video" },
              {
                kind: "bubbles",
                messages: [
                  { from: "bot", text: "Great session today! Your opening was clear. Next time, try pausing after the agenda." },
                  { from: "user", text: "Thanks! Could we practise handling questions on Thursday?" },
                  { from: "bot", text: "Yes. I'll bring three tricky ones from real meetings. Is 12:30 still good?" },
                  { from: "user", text: "Perfect" },
                ],
              },
            ],
            footer: [{ kind: "input", placeholder: "Message Daniel", icon: "mic" }],
          },
          {
            label: "Session notes",
            blocks: [
              { kind: "header", title: "Session notes", sub: "Tue 4 Nov · 15 min", back: true, action: "download" },
              { kind: "hero", label: "Your speaking time", value: "9m 40s", sub: "64% of the session · up from 51%", chips: ["Clear opening", "Good pace"] },
              { kind: "section", title: "Practise next" },
              {
                kind: "goals",
                items: [
                  { label: "Pausing after key points", value: 40, meta: "Try it in your next stand-up" },
                  { label: "Linking ideas", value: 65, meta: "“Building on that…”, “which means…”", color: "#FF8A3D" },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Book next session" }],
          },
          {
            label: "Settings",
            blocks: [
              { kind: "header", title: "Settings" },
              { kind: "section", title: "When I can practise" },
              {
                kind: "toggles",
                items: [
                  { title: "Mornings", sub: "Before 10 AM", on: true },
                  { title: "Lunchtime", sub: "12 to 2 PM", on: true },
                  { title: "After work", sub: "After 5 PM", on: false },
                ],
              },
              { kind: "section", title: "Notifications" },
              {
                kind: "toggles",
                items: [
                  { title: "Tutor messages", sub: "Push notifications", on: true },
                  { title: "Weekly progress email", sub: "Every Monday", on: true },
                ],
              },
              { kind: "rows", items: [{ icon: "briefcase", title: "Provided by Hartwell Group", sub: "8 sessions a month, paid by your employer" }] },
            ],
            tabbar: { items: ["home", "calendar", "chat", "user"], active: 3 },
          },
        ],
      },
    },
    {
      caption: "Product site: how Fluentry works for employers and their teams",
      spec: {
        template: "marketing",
        announcement: "New: monthly progress reports for people teams",
        links: ["How it works", "For employers", "Tutors", "Pricing", "Stories"],
        cta: "Book a demo",
        hero: {
          eyebrow: "Speaking practice for work",
          title: "Your team, speaking up in every meeting",
          body: "Fifteen-minute sessions with expert tutors, booked around the workday. Employers see progress, not paperwork.",
          primary: "Book a demo",
          secondary: "See how it works",
          proof: "from 2,400 employee reviews",
          visual: {
            kind: "phone",
            phone: home,
            cards: [
              { icon: "calendar", title: "Next session · 12:30", sub: "15 minutes with Daniel" },
              { icon: "trend", title: "Week-four retention +118%", sub: "Across pilot companies" },
              { icon: "award", title: "6.4 sessions a month", sub: "Average per person" },
            ],
          },
        },
        logos: { label: "Offered by teams at", names: ["Hartwell", "Norrland", "Ostara", "Kestrel Labs", "Brightmoor"] },
        section: {
          title: "Built for the workday",
          kind: "features",
          features: [
            { icon: "clock", title: "Fits between meetings", body: "Sessions are 15 minutes and booked from the free slots in your calendar." },
            { icon: "users", title: "Tutors who know work", body: "Every tutor has coached people in real teams, from stand-ups to client pitches." },
            { icon: "chart", title: "Progress for people teams", body: "Monthly reports show attendance and progress, never what was said in a session." },
          ],
        },
      },
    },
  ],
};
