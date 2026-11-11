import type { Badge, Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Shiftready",
  mark: "shield",
  primary: "#F5B800",
  onPrimary: "#1A1F27",
  accent: "#1A1F27",
  ink: "#1A1F27",
  muted: "#667085",
  canvas: "#F4F5F7",
  surface: "#FFFFFF",
  line: "#E4E7EC",
  sidebar: { bg: "#1A1F27", ink: "#D0D5DD", activeBg: "#2A313C", activeInk: "#FFFFFF" },
  font: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  display: '"DIN Alternate", system-ui, sans-serif',
  radius: 10,
};

const nav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Overview" },
    { icon: "users", label: "Staff" },
    { icon: "award", label: "Certifications", count: 38 },
    { icon: "book", label: "Courses" },
    { icon: "pin", label: "Sites" },
    { icon: "chart", label: "Reports" },
    { icon: "settings", label: "Settings" },
  ],
  active,
  workspace: "Harbourline Logistics",
  user: { name: "Omar Khalil", role: "Operations manager" },
  search: "Search staff, certificates and sites",
});

const due = (days: number): { badge: Badge } => ({ badge: { label: `Due in ${days} days`, tone: "warn" } });
const valid = { badge: { label: "Valid", tone: "good" as const } };
const lapsed = { badge: { label: "Lapsed", tone: "bad" as const } };

export const shiftready: ProjectScreens = {
  slug: "shiftready",
  brand,
  screens: [
    {
      caption: "Training dashboard: certifications due for renewal across warehouse sites",
      flow: "dashboard",
      spec: {
        template: "dashboard",
        nav: nav("Overview"),
        title: "Certification overview",
        subtitle: "4 sites · 1,126 staff · updated 10 minutes ago",
        actions: ["Download report", "Assign certification"],
        kpis: [
          { label: "Staff fully certified", value: "97.8%", delta: "+6.2 pts since Feb", icon: "shield", spark: [91.6, 92.8, 94.1, 95.3, 96.4, 97.1, 97.8] },
          { label: "Due in 30 days", value: "38", delta: "12 at Jebel Ali", tone: "warn", icon: "clock" },
          { label: "Lapsed", value: "3", delta: "−91% since launch", icon: "flag" },
          { label: "Time to assign", value: "2 min", delta: "per certification", tone: "info", icon: "zap" },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Renewals due by month",
            subtitle: "All sites, next six months",
            kind: "stacked",
            labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
            series: [
              { name: "Forklift", values: [22, 18, 30, 26, 14, 20] },
              { name: "Working at height", values: [9, 14, 8, 12, 16, 10], color: "#1A1F27" },
              { name: "First aid", values: [7, 5, 11, 6, 9, 8], color: "#98A2B3" },
            ],
            ranges: ["Quarter", "6 months"],
          },
        },
        side: {
          kind: "bars",
          title: "Fully certified by site",
          action: "All sites",
          items: [
            { label: "Sharjah", value: 99.2, display: "99.2%", color: "#12B76A" },
            { label: "Jebel Ali", value: 98.9, display: "98.9%", color: "#12B76A" },
            { label: "Dubai South", value: 97.4, display: "97.4%" },
            { label: "Abu Dhabi", value: 96.1, display: "96.1%" },
          ],
        },
        bottom: [
          {
            kind: "table",
            table: {
              title: "Due for renewal",
              columns: ["Staff member", "Certification", "Site", "Expires", "Status", ""],
              rows: [
                [{ text: "Rashid Al Amiri", sub: "Forklift operator", avatar: "Rashid Al Amiri" }, "Forklift operation", "Jebel Ali", "12 Jun 2026", due(21), { actions: ["Remind"] }],
                [{ text: "Joseph Mwangi", sub: "Reach truck operator", avatar: "Joseph Mwangi" }, "Working at height", "Dubai South", "18 Jun 2026", due(27), { actions: ["Remind"] }],
                [{ text: "Anil Kumar", sub: "Shift supervisor", avatar: "Anil Kumar" }, "First aid", "Abu Dhabi", "20 Jun 2026", due(29), { actions: ["Remind"] }],
              ],
            },
          },
        ],
      },
    },
    {
      caption: "Staff certifications: who is valid, due soon or lapsed, with bulk reminders",
      flow: "reporting",
      spec: {
        template: "list",
        nav: nav("Certifications"),
        title: "Forklift operation",
        subtitle: "Certification · renew every 3 years · all sites",
        actions: ["Export", "Assign certification"],
        tabs: {
          items: [
            { label: "All", count: 412 },
            { label: "Due in 30 days", count: 22 },
            { label: "Lapsed", count: 1 },
            { label: "Valid", count: 389 },
          ],
          active: "All",
        },
        filters: ["Site: All", "Shift: All", "Supervisor"],
        bulk: { label: "3 selected", actions: ["Send reminder", "Book renewal"] },
        table: {
          columns: ["Staff member", "Site", "Shift", "Certified", "Expires", "Status"],
          selected: [0, 1, 2],
          rows: [
            [{ text: "Rashid Al Amiri", sub: "Forklift operator", avatar: "Rashid Al Amiri" }, "Jebel Ali", "Night", "12 Jun 2023", "12 Jun 2026", due(21)],
            [{ text: "Joseph Mwangi", sub: "Reach truck operator", avatar: "Joseph Mwangi" }, "Dubai South", "Day", "15 Jun 2023", "15 Jun 2026", due(24)],
            [{ text: "Bilal Haider", sub: "Forklift operator", avatar: "Bilal Haider" }, "Jebel Ali", "Day", "28 Jun 2023", "28 Jun 2026", due(37)],
            [{ text: "Grace Wanjiru", sub: "Forklift operator", avatar: "Grace Wanjiru" }, "Sharjah", "Evening", "2 May 2023", "2 May 2026", lapsed],
            [{ text: "Mohammed Saleh", sub: "Senior operator", avatar: "Mohammed Saleh" }, "Abu Dhabi", "Day", "9 Jan 2025", "9 Jan 2028", valid],
            [{ text: "Priyanka Das", sub: "Forklift operator", avatar: "Priyanka Das" }, "Dubai South", "Night", "21 Mar 2025", "21 Mar 2028", valid],
            [{ text: "Tariq Nasser", sub: "Forklift operator", avatar: "Tariq Nasser" }, "Jebel Ali", "Evening", "4 Nov 2024", "4 Nov 2027", valid],
            [{ text: "Elif Demir", sub: "Shift supervisor", avatar: "Elif Demir" }, "Sharjah", "Day", "17 Aug 2024", "17 Aug 2027", valid],
          ],
        },
        footer: "Showing 1–8 of 412",
      },
    },
  ],
};
