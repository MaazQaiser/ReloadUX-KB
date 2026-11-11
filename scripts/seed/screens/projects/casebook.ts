import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Casebook",
  mark: "book",
  primary: "#1F2E4D",
  onPrimary: "#FFFFFF",
  accent: "#C2A16B",
  ink: "#1A2133",
  muted: "#6A7186",
  canvas: "#F6F5F2",
  surface: "#FFFFFF",
  line: "#E6E3DC",
  sidebar: { bg: "#1F2E4D", ink: "#E7E9F0", activeBg: "rgba(255,255,255,.1)", activeInk: "#FFFFFF" },
  font: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  display: 'Charter, "Iowan Old Style", Georgia, serif',
  radius: 10,
};

const nav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Dashboard" },
    { icon: "briefcase", label: "Matters", count: 46 },
    { icon: "calendar", label: "Calendar" },
    { icon: "folder", label: "Documents" },
    { icon: "clock", label: "Time and billing" },
    { icon: "users", label: "Contacts" },
    { icon: "chart", label: "Reports" },
  ],
  active,
  workspace: "Harlow & Pine LLP",
  user: { name: "Daniel Reyes", role: "Associate" },
  search: "Search matters, documents and contacts",
});

const open = { badge: { label: "Open", tone: "info" as const } };
const court = { badge: { label: "Awaiting court", tone: "warn" as const } };
const closing = { badge: { label: "Closing", tone: "good" as const } };

export const casebook: ProjectScreens = {
  slug: "casebook",
  brand,
  screens: [
    {
      caption: "Case dashboard: open matters, court deadlines and billable hours",
      flow: "reporting",
      spec: {
        template: "dashboard",
        nav: nav("Dashboard"),
        title: "Good afternoon, Daniel",
        subtitle: "4 deadlines this week · 2 hearings",
        actions: ["Log time", "New matter"],
        kpis: [
          { label: "Open matters", value: "46", delta: "+3 this month", icon: "briefcase" },
          { label: "Deadlines this week", value: "4", delta: "1 due today", tone: "bad", icon: "flag" },
          { label: "Billable hours, September", value: "128.5", delta: "82% of target", tone: "info", icon: "clock", spark: [18, 26, 22, 31, 29, 34, 30, 36] },
          { label: "Unbilled time", value: "$41,280", delta: "ready to invoice", tone: "warn", icon: "receipt" },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Hours by week",
            subtitle: "All matters you're working on",
            kind: "stacked",
            labels: ["Jul 17", "Jul 24", "Jul 31", "Aug 7", "Aug 14", "Aug 21", "Aug 28", "Sep 4"],
            series: [
              { name: "Billable", values: [31, 34, 28, 36, 33, 38, 30, 35] },
              { name: "Non-billable", values: [6, 5, 8, 4, 7, 5, 9, 6], color: "#C2A16B" },
            ],
            ranges: ["Month", "Quarter"],
          },
        },
        side: {
          kind: "list",
          title: "Upcoming deadlines",
          action: "Calendar",
          items: [
            { icon: "flag", title: "Reply brief due", sub: "Harlow v. Brennan Freight · 5:00 PM", badge: { label: "Today", tone: "bad" } },
            { icon: "scale", title: "Motion hearing", sub: "Okafor Holdings v. Lister · 9:30 AM", badge: { label: "Thu", tone: "warn" } },
            { icon: "file", title: "Discovery responses", sub: "Meridian Bank v. Castell", badge: { label: "Fri", tone: "info" } },
            { icon: "users", title: "Deposition of J. Castell", sub: "Meridian Bank v. Castell", badge: { label: "Mon", tone: "neutral" } },
          ],
        },
        bottom: [
          {
            kind: "table",
            table: {
              title: "Active matters",
              columns: ["Matter", "Client", "Practice area", "Next deadline", "Hours", "Status"],
              numeric: [4],
              rows: [
                [{ text: "Harlow v. Brennan Freight", sub: "CB-2023-0418", strong: true }, "Harlow Logistics", "Commercial", "Reply brief · Today", "42.5", open],
                [{ text: "Okafor Holdings v. Lister", sub: "CB-2023-0377", strong: true }, "Okafor Holdings", "Contract", "Hearing · Thu", "31.0", court],
                [{ text: "Meridian Bank v. Castell", sub: "CB-2023-0352", strong: true }, "Meridian Bank", "Fraud", "Discovery · Fri", "57.25", open],
              ],
            },
          },
        ],
      },
    },
    {
      caption: "Casebook design system: colour, type scale and core components",
      spec: {
        template: "board",
        kind: "Design system",
        version: "v2.1",
        colors: [
          { name: "Navy", hex: "#1F2E4D", ink: "#FFFFFF" },
          { name: "Brass", hex: "#C2A16B", ink: "#1F2E4D" },
          { name: "Paper", hex: "#F6F5F2", ink: "#1A2133" },
          { name: "Slate", hex: "#6A7186", ink: "#FFFFFF" },
          { name: "Signal", hex: "#B4412F", ink: "#FFFFFF" },
          { name: "Ledger", hex: "#2F7A55", ink: "#FFFFFF" },
        ],
        type: {
          family: "Charter and Helvetica Neue",
          display: brand.display,
          scale: [
            { label: "Display", size: 28, weight: 700, text: "Harlow v. Brennan" },
            { label: "Heading", size: 24, weight: 700, text: "Upcoming deadlines" },
            { label: "Body", size: 15, weight: 400, text: "Reply brief is due by 5:00 PM today." },
            { label: "Label", size: 12, weight: 600, text: "PRACTICE AREA · COMMERCIAL" },
          ],
        },
        showcase: {
          kind: "components",
          buttons: ["File motion", "Add note", "Cancel"],
          badges: [
            { label: "Open", tone: "info" },
            { label: "Awaiting court", tone: "warn" },
            { label: "Settled", tone: "good" },
            { label: "Deadline today", tone: "bad" },
          ],
          fields: [
            { label: "Matter number", value: "CB-2023-0418" },
            { label: "Practice area", value: "Commercial litigation", select: true },
          ],
          row: {
            columns: ["Matter", "Next deadline", "Hours", "Status"],
            cells: ["Harlow v. Brennan Freight", "Reply brief · 14 Sep", "42.5 h"],
            sub: "CB-2023-0418",
            badge: { label: "Open", tone: "info" },
          },
          tabs: ["Matters", "Calendar", "Billing"],
          toggle: "Email me before deadlines",
        },
      },
    },
    {
      caption: "Matters list: every open case with its client, next deadline and hours",
      flow: "reporting",
      spec: {
        template: "list",
        nav: nav("Matters"),
        title: "Matters",
        subtitle: "46 open · 9 awaiting court",
        actions: ["Export", "New matter"],
        tabs: { items: [{ label: "All", count: 46 }, { label: "Mine", count: 18 }, { label: "Awaiting court", count: 9 }, { label: "Closing", count: 4 }], active: "Mine" },
        filters: ["Practice area", "Partner", "Status"],
        table: {
          columns: ["Matter", "Client", "Responsible", "Next deadline", "Hours", "Status"],
          numeric: [4],
          rows: [
            [{ text: "Harlow v. Brennan Freight", sub: "CB-2023-0418", strong: true }, "Harlow Logistics", { text: "Daniel Reyes", avatar: "Daniel Reyes" }, "Reply brief · Today", "42.5", open],
            [{ text: "Okafor Holdings v. Lister", sub: "CB-2023-0377", strong: true }, "Okafor Holdings", { text: "Grace Whitman", avatar: "Grace Whitman" }, "Hearing · Thu 9:30", "31.0", court],
            [{ text: "Meridian Bank v. Castell", sub: "CB-2023-0352", strong: true }, "Meridian Bank", { text: "Daniel Reyes", avatar: "Daniel Reyes" }, "Discovery · Fri", "57.25", open],
            [{ text: "In re Sutter Mills", sub: "CB-2023-0341", strong: true }, "Sutter Mills Co.", { text: "Paul Akande", avatar: "Paul Akande" }, "Status report · 19 Sep", "18.0", court],
            [{ text: "Vance v. Northgate Storage", sub: "CB-2023-0329", strong: true }, "Tessa Vance", { text: "Daniel Reyes", avatar: "Daniel Reyes" }, "Mediation · 22 Sep", "24.75", open],
            [{ text: "Linden Foods v. Aster Co.", sub: "CB-2023-0310", strong: true }, "Linden Foods", { text: "Grace Whitman", avatar: "Grace Whitman" }, "Settlement draft · 25 Sep", "66.5", closing],
            [{ text: "Pryce v. Calder Estates", sub: "CB-2023-0298", strong: true }, "Owen Pryce", { text: "Daniel Reyes", avatar: "Daniel Reyes" }, "Witness list · 28 Sep", "12.25", open],
            [{ text: "Ashby Freight v. Rook", sub: "CB-2023-0287", strong: true }, "Ashby Freight", { text: "Paul Akande", avatar: "Paul Akande" }, "Ruling expected", "39.0", court],
          ],
        },
        footer: "Showing 1–8 of 18",
      },
    },
  ],
};
