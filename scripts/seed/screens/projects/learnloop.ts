import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Learnloop",
  mark: "loop",
  primary: "#2364E8",
  onPrimary: "#FFFFFF",
  accent: "#FFC53D",
  ink: "#14213D",
  muted: "#64708A",
  canvas: "#F5F8FE",
  surface: "#FFFFFF",
  line: "#E3E9F5",
  sidebar: { bg: "#FFFFFF", ink: "#14213D", activeBg: "#EAF1FF", activeInk: "#2364E8" },
  font: '"Avenir Next", Avenir, system-ui, sans-serif',
  display: 'Futura, "Avenir Next", sans-serif',
  radius: 14,
};

const nav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Home" },
    { icon: "users", label: "Classes" },
    { icon: "book", label: "Lessons" },
    { icon: "file", label: "Assignments", count: 3 },
    { icon: "chart", label: "Progress" },
    { icon: "chat", label: "Messages" },
  ],
  active,
  workspace: "Maple Grove School",
  user: { name: "Elena Brooks", role: "Year 7 maths teacher" },
  search: "Ask for a lesson, like “fractions with pizza slices”",
});

const assign = { actions: ["Assign"] };

export const learnloop: ProjectScreens = {
  slug: "learnloop",
  brand,
  screens: [
    {
      caption: "Teacher dashboard: assigned lessons, class progress and students who need a nudge",
      flow: "dashboard",
      spec: {
        template: "dashboard",
        nav: nav("Home"),
        title: "Welcome back, Elena",
        subtitle: "Tuesday · 3 classes today",
        actions: ["Find a lesson", "Assign lesson"],
        kpis: [
          { label: "Lessons assigned", value: "18", delta: "this week", tone: "info", icon: "book" },
          { label: "Average completion", value: "76%", delta: "+5% vs last week", icon: "check", spark: [61, 64, 66, 65, 70, 72, 74, 76] },
          { label: "Students needing help", value: "4", delta: "flagged by quiz scores", tone: "warn", icon: "flag" },
          { label: "Practice minutes", value: "1,240", delta: "+12% vs last week", icon: "clock", spark: [820, 900, 870, 1010, 1080, 1120, 1190, 1240] },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Lesson completion by class",
            subtitle: "This week's assignments",
            kind: "stacked",
            labels: ["7A", "7B", "7C", "8A", "8B"],
            series: [
              { name: "Completed", values: [22, 17, 19, 24, 15] },
              { name: "In progress", values: [5, 7, 6, 3, 8], color: "#9CBBF7" },
              { name: "Not started", values: [2, 5, 3, 1, 6], color: "#E3E9F5" },
            ],
            ranges: ["Today", "This week"],
          },
        },
        side: {
          kind: "list",
          title: "Needs a nudge",
          action: "View all",
          items: [
            { avatar: "Leo Martins", title: "Leo Martins", sub: "7B · Fractions quiz 42%", badge: { label: "Low score", tone: "warn" } },
            { avatar: "Aisha Bello", title: "Aisha Bello", sub: "7A · 3 lessons overdue", badge: { label: "Overdue", tone: "bad" } },
            { avatar: "Tom Fischer", title: "Tom Fischer", sub: "7C · No activity in 6 days", badge: { label: "Inactive", tone: "neutral" } },
            { avatar: "Mia Chen", title: "Mia Chen", sub: "7B · Asked for help on ratios", badge: { label: "Help asked", tone: "info" } },
          ],
        },
        bottom: [
          {
            kind: "table",
            table: {
              title: "Assigned this week",
              columns: ["Lesson", "Class", "Due", "Completion"],
              rows: [
                [{ text: "Equivalent fractions with fraction walls", sub: "Interactive · 20 min", icon: "grid" }, "7B", "Thu", { progress: 68, label: "68%" }],
                [{ text: "Ratio problems in recipes", sub: "Worksheet · 25 min", icon: "file" }, "7A", "Fri", { progress: 81, label: "81%" }],
                [{ text: "Negative numbers on a thermometer", sub: "Video · 12 min", icon: "video" }, "7C", "Mon", { progress: 44, label: "44%" }],
              ],
            },
          },
        ],
      },
    },
    {
      caption: "Lesson search: a teacher asks in plain words and gets matching lessons with reasons",
      spec: {
        template: "list",
        nav: nav("Lessons"),
        title: "Lessons",
        subtitle: "Results for “something visual on equivalent fractions for 7B, about 20 minutes”",
        actions: ["Save search", "Create a lesson"],
        tabs: { items: [{ label: "All results", count: 24 }, { label: "Interactive", count: 11 }, { label: "Videos", count: 8 }, { label: "Worksheets", count: 5 }], active: "All results" },
        filters: ["Year 7", "Up to 25 min", "Visual"],
        table: {
          columns: ["Lesson", "Type", "Length", "Year", "Match", ""],
          rows: [
            [{ text: "Fraction walls: seeing equal parts", sub: "Build and compare walls", icon: "grid" }, { badge: { label: "Interactive", tone: "info" } }, "20 min", "7", { progress: 96, label: "96%" }, assign],
            [{ text: "Pizza fractions: same amount, different cuts", sub: "Animated explainer", icon: "video" }, { badge: { label: "Video", tone: "brand" } }, "12 min", "6–7", { progress: 91, label: "91%" }, assign],
            [{ text: "Fractions on a number line", sub: "Drag and drop practice", icon: "grid" }, { badge: { label: "Interactive", tone: "info" } }, "18 min", "7", { progress: 88, label: "88%" }, assign],
            [{ text: "Equivalent fractions practice set", sub: "12 questions with hints", icon: "file" }, { badge: { label: "Worksheet", tone: "neutral" } }, "25 min", "7", { progress: 84, label: "84%" }, assign],
            [{ text: "Folding paper fractions", sub: "Hands-on, with a printable", icon: "video" }, { badge: { label: "Video", tone: "brand" } }, "8 min", "6–7", { progress: 79, label: "79%" }, assign],
            [{ text: "Fractions in recipes", sub: "Scale a pancake recipe", icon: "grid" }, { badge: { label: "Interactive", tone: "info" } }, "22 min", "7–8", { progress: 74, label: "74%" }, assign],
          ],
        },
        footer: "Showing 6 of 24 lessons",
        aside: [
          {
            kind: "callout",
            icon: "sparkle",
            title: "Why these lessons",
            body: "They use visual models, fit in 25 minutes and match the fractions unit 7B is on now.",
            action: "Refine search",
          },
          {
            kind: "list",
            title: "Recent searches",
            items: [
              { icon: "search", title: "Ratio problems with recipes", sub: "Yesterday" },
              { icon: "search", title: "Short warm-up on negative numbers", sub: "Monday" },
              { icon: "search", title: "Angles in real buildings", sub: "Last week" },
            ],
          },
        ],
      },
    },
  ],
};
