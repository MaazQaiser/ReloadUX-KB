import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Calmly",
  suffix: "Care",
  mark: "leaf",
  primary: "#2F6F65",
  onPrimary: "#FFFFFF",
  accent: "#F2B39B",
  ink: "#1D2B28",
  muted: "#66756F",
  canvas: "#F5F7F3",
  surface: "#FFFFFF",
  line: "#E3E8E2",
  sidebar: { bg: "#FFFFFF", ink: "#1D2B28", activeBg: "#E6F0EC", activeInk: "#2F6F65" },
  font: '"Avenir Next", Avenir, system-ui, sans-serif',
  display: '"Avenir Next", Avenir, system-ui, sans-serif',
  radius: 16,
};

const patientNav: NavSpec = {
  items: [
    { icon: "home", label: "Home" },
    { icon: "chat", label: "Talk to Calmly" },
    { icon: "calendar", label: "Appointments" },
    { icon: "inbox", label: "Messages", count: 2 },
    { icon: "heart", label: "Care plan" },
    { icon: "book", label: "Resources" },
  ],
  active: "Talk to Calmly",
  user: { name: "Jordan Ellis", role: "Patient" },
  search: "Search appointments and messages",
};

const careTeamNav: NavSpec = {
  items: [
    { icon: "home", label: "Today" },
    { icon: "inbox", label: "Inbox", count: 12 },
    { icon: "users", label: "Patients" },
    { icon: "calendar", label: "Schedule" },
    { icon: "file", label: "Intake queue", count: 5 },
    { icon: "chart", label: "Reports" },
  ],
  active: "Inbox",
  workspace: "Riverside Clinic",
  user: { name: "Rosa Delgado", role: "Intake coordinator" },
  search: "Search patients and messages",
};

export const calmlyCare: ProjectScreens = {
  slug: "calmly-care",
  brand,
  screens: [
    {
      caption: "Intake chat: the assistant asks about symptoms before booking a therapy session",
      flow: "onboarding",
      spec: {
        template: "chatbot",
        nav: patientNav,
        header: { title: "Calmly intake assistant", sub: "About 4 minutes · You can stop any time", badge: { label: "Private", tone: "good" } },
        messages: [
          { from: "bot", text: "Hi Jordan, I'm here to help you find the right support. What's been on your mind lately?" },
          { from: "user", text: "I've been anxious most days and I'm not sleeping well. It's starting to affect work." },
          {
            from: "bot",
            text: "Thanks for telling me, that sounds tiring. How long has this been going on?",
            options: [
              { title: "A few weeks", sub: "Less than a month" },
              { title: "One to six months", sub: "It started around the summer", selected: true },
              { title: "Longer than six months", sub: "It's been building for a while" },
            ],
          },
          { from: "user", text: "One to six months" },
          { from: "bot", text: "Got it. Would you like to see someone online or in person?" },
        ],
        chips: ["Online is fine", "In person, near me", "No preference"],
        composer: "Type your answer, or pick one above",
        disclaimer: "Calmly's assistant doesn't diagnose. If you're in crisis, call or text 988 any time.",
        panel: {
          kind: "summary",
          title: "Your intake so far",
          sub: "Shared with your care team when you book",
          panels: [
            {
              kind: "steps",
              title: "Progress",
              steps: [
                { label: "About you", meta: "Name, age, pronouns", state: "done" },
                { label: "What's going on", meta: "Anxiety, sleep", state: "done" },
                { label: "How long", meta: "One to six months", state: "done" },
                { label: "Preferences", meta: "Online or in person", state: "current" },
                { label: "Insurance", meta: "Optional", state: "todo" },
              ],
            },
            {
              kind: "fields",
              title: "Summary",
              fields: [
                { label: "Main concern", value: "Anxiety" },
                { label: "Sleep", value: "Hard to fall asleep" },
                { label: "Duration", value: "1–6 months" },
                { label: "Goal", value: "Feel calmer at work" },
              ],
            },
          ],
        },
      },
    },
    {
      caption: "Patient app: choosing a therapist, picking a time and confirming the booking",
      flow: "booking",
      spec: {
        template: "mobile",
        backdrop: "linear-gradient(150deg,#E3EEE9 0%,#F6E6DC 100%)",
        headline: { eyebrow: "Booking", title: "From match to booked in under a minute", ink: "#1D2B28" },
        phones: [
          {
            label: "Your matches",
            blocks: [
              { kind: "header", title: "Your matches", sub: "Based on your intake chat", action: "filter" },
              { kind: "chips", items: ["All", "Online", "This week", "Anxiety"], active: 0 },
              { kind: "profile", name: "Dr. Maya Patel", role: "Clinical psychologist", meta: "4.9 · 212 sessions", tags: ["Anxiety", "Sleep", "CBT"] },
              { kind: "profile", name: "Chris Okafor", role: "Clinical social worker", meta: "4.8 · 168 sessions", tags: ["Stress", "Work", "Online"] },
              { kind: "profile", name: "Elena Ruiz", role: "Family therapist", meta: "4.9 · 301 sessions", tags: ["Anxiety", "Relationships"] },
            ],
            tabbar: { items: ["home", "chat", "calendar", "inbox", "user"], active: 2 },
          },
          {
            label: "Pick a time",
            blocks: [
              { kind: "header", title: "Dr. Maya Patel", sub: "50-minute video session", back: true, action: "heart" },
              { kind: "section", title: "March", action: "Next week" },
              {
                kind: "days",
                items: [
                  { day: "Mon", date: "10" },
                  { day: "Tue", date: "11" },
                  { day: "Wed", date: "12" },
                  { day: "Thu", date: "13" },
                  { day: "Fri", date: "14" },
                ],
                active: 1,
              },
              { kind: "section", title: "Available times" },
              { kind: "slots", items: ["8:30 AM", "9:15 AM", "11:00 AM", "1:30 PM", "4:00 PM", "5:45 PM"], active: 3 },
              { kind: "rows", items: [{ icon: "video", title: "Video session", sub: "Join in the app, nothing to install", right: "$30", rightSub: "copay" }] },
            ],
            footer: [{ kind: "cta", label: "Book Tue, Mar 11 · 1:30 PM" }],
          },
          {
            label: "Booked",
            blocks: [
              {
                kind: "confirm",
                title: "You're booked",
                body: "Dr. Patel will read your intake before the session.",
                lines: [
                  { label: "When", value: "Tue, Mar 11 · 1:30 PM" },
                  { label: "Where", value: "Video, in the app" },
                  { label: "Copay", value: "$30" },
                ],
              },
              { kind: "section", title: "Before your session" },
              {
                kind: "rows",
                items: [
                  { icon: "file", title: "Intake summary", sub: "Shared with Dr. Patel", right: "View" },
                  { icon: "bell", title: "Reminder", sub: "One hour before", right: "On", tone: "good" },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Add to calendar", icon: "calendar", secondary: "Message Dr. Patel" }],
          },
        ],
      },
    },
    {
      caption: "Care team inbox: patient messages with suggested replies and the patient's care journey",
      flow: "messaging",
      spec: {
        template: "inbox",
        nav: careTeamNav,
        title: "Inbox",
        filters: ["All", "Unread", "Intake", "Billing"],
        threads: [
          { name: "Jordan Ellis", preview: "Can I move my Tuesday session to later in the day?", time: "9:42", unread: true, badge: { label: "Reschedule", tone: "info" } },
          { name: "Priya Raman", preview: "Thank you! The breathing exercise really helped last night.", time: "9:10" },
          { name: "Marcus Hill", preview: "I haven't received the intake link yet. Could you resend it?", time: "8:55", unread: true, badge: { label: "Intake", tone: "warn" } },
          { name: "Hannah Cole", preview: "Is my insurance in network for in-person sessions?", time: "Yesterday", badge: { label: "Billing", tone: "neutral" } },
          { name: "Daniel Kim", preview: "Running five minutes late to today's session, sorry!", time: "Yesterday" },
          { name: "Sofia Marin", preview: "Could I switch to a therapist who speaks Spanish?", time: "Mon" },
        ],
        active: 0,
        thread: {
          name: "Jordan Ellis",
          sub: "Patient since March · Dr. Maya Patel",
          badge: { label: "Reschedule", tone: "info" },
          messages: [
            { from: "them", author: "Jordan Ellis", text: "Hi! Can I move my Tuesday session to later in the day? Something came up at work.", time: "9:42 AM" },
            { from: "us", author: "Rosa Delgado", text: "Of course. Dr. Patel has 4:00 PM or 5:45 PM open on Tuesday. Which works better for you?", time: "9:47 AM" },
            { from: "them", author: "Jordan Ellis", text: "5:45 would be perfect, thank you!", time: "9:49 AM" },
          ],
          reply: "Write a reply to Jordan",
          suggestions: ["Confirm 5:45 PM and send the invite", "Share the session prep note"],
        },
        aside: [
          {
            kind: "fields",
            title: "Patient",
            fields: [
              { label: "Next session", value: "Tue, Mar 11" },
              { label: "Time", value: "1:30 PM" },
              { label: "Clinician", value: "Dr. Maya Patel" },
              { label: "Format", value: "Video" },
            ],
          },
          {
            kind: "steps",
            title: "Care journey",
            steps: [
              { label: "Intake chat", meta: "Completed Mar 3", state: "done" },
              { label: "First session", meta: "Tue, Mar 11", state: "current" },
              { label: "Care plan review", meta: "After four sessions", state: "todo" },
            ],
          },
        ],
      },
    },
  ],
};
