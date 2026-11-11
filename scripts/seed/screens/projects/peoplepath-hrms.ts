import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Peoplepath",
  mark: "path",
  primary: "#E5533D",
  onPrimary: "#FFFFFF",
  accent: "#FFC857",
  ink: "#1F2333",
  muted: "#6B7080",
  canvas: "#F7F7F8",
  surface: "#FFFFFF",
  line: "#E8E8EC",
  sidebar: { bg: "#1F2333", ink: "#E9EAF0", activeBg: "rgba(255,255,255,.09)", activeInk: "#FFFFFF" },
  font: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  display: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  radius: 12,
};

const nav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Dashboard" },
    { icon: "users", label: "People" },
    { icon: "calendar", label: "Leave", count: 7 },
    { icon: "wallet", label: "Payroll" },
    { icon: "clock", label: "Attendance" },
    { icon: "chart", label: "Reports" },
    { icon: "settings", label: "Settings" },
  ],
  active,
  workspace: "Brightline Foods",
  user: { name: "Nadia Hussain", role: "HR manager" },
  search: "Search people, requests and reports",
});

const pkr = (amount: string) => `PKR ${amount}`;

export const peoplepathHrms: ProjectScreens = {
  slug: "peoplepath-hrms",
  brand,
  screens: [
    {
      caption: "HR dashboard: headcount, the next payroll run and leave requests approved in one click",
      flow: "dashboard",
      spec: {
        template: "dashboard",
        nav: nav("Dashboard"),
        title: "Good morning, Nadia",
        subtitle: "Tuesday, 12 November · Brightline Foods",
        actions: ["Export", "Add employee"],
        kpis: [
          { label: "Headcount", value: "214", delta: "+6 this month", icon: "users", spark: [196, 199, 201, 203, 205, 208, 210, 214] },
          { label: "On leave today", value: "9", delta: "3 back tomorrow", tone: "neutral", icon: "calendar" },
          { label: "Open positions", value: "7", delta: "2 in final round", tone: "info", icon: "briefcase" },
          { label: "Next payroll", value: pkr("18.4M"), delta: "Runs 28 Nov", tone: "warn", icon: "wallet" },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Hires and exits",
            subtitle: "Last six months, all departments",
            kind: "bar",
            labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
            series: [
              { name: "Hires", values: [8, 12, 6, 9, 14, 11] },
              { name: "Exits", values: [4, 3, 5, 2, 6, 3], color: "#C9CCD6" },
            ],
            ranges: ["Quarter", "6 months"],
          },
        },
        side: {
          kind: "list",
          title: "Leave requests",
          action: "View all 7",
          items: [
            { avatar: "Bilal Qureshi", title: "Bilal Qureshi", sub: "Annual · 18–22 Nov · 5 days", actions: ["Approve"] },
            { avatar: "Sana Iftikhar", title: "Sana Iftikhar", sub: "Sick · Today · 1 day", actions: ["Approve"] },
            { avatar: "Imran Sheikh", title: "Imran Sheikh", sub: "Work from home · 15 Nov", actions: ["Approve"] },
            { avatar: "Mariam Aslam", title: "Mariam Aslam", sub: "Annual · 23 Dec–2 Jan · 7 days", actions: ["Approve"] },
          ],
        },
        bottom: [
          {
            kind: "table",
            table: {
              title: "Payroll run · November",
              columns: ["Employee", "Department", "Base", "Overtime", "Net pay", "Status"],
              numeric: [2, 3, 4],
              rows: [
                [{ text: "Areeba Khalid", sub: "Finance analyst", avatar: "Areeba Khalid" }, "Finance", pkr("185,000"), pkr("0"), pkr("171,400"), { badge: { label: "Ready", tone: "good" } }],
                [{ text: "Danish Mirza", sub: "Operations lead", avatar: "Danish Mirza" }, "Operations", pkr("240,000"), pkr("12,500"), pkr("232,800"), { badge: { label: "Ready", tone: "good" } }],
                [{ text: "Hafsa Baig", sub: "Warehouse supervisor", avatar: "Hafsa Baig" }, "Logistics", pkr("120,000"), pkr("18,000"), pkr("129,900"), { badge: { label: "Check overtime", tone: "warn" } }],
              ],
            },
          },
        ],
      },
    },
    {
      caption: "Headcount report: people, hires, exits and attrition by department",
      flow: "reporting",
      spec: {
        template: "list",
        nav: nav("Reports"),
        title: "Headcount report",
        subtitle: "All departments · as of 12 November",
        actions: ["Schedule email", "Download PDF"],
        tabs: { items: [{ label: "Headcount" }, { label: "Attrition" }, { label: "Leave balances" }, { label: "Payroll cost" }], active: "Headcount" },
        filters: ["Location: All", "Employment: Full-time", "Year to date"],
        table: {
          columns: ["Department", "Head of department", "People", "Hires", "Exits", "Attrition"],
          numeric: [2, 3, 4],
          rows: [
            [{ text: "Operations", sub: "4 teams", strong: true }, { text: "Danish Mirza", avatar: "Danish Mirza" }, "62", "14", "6", { progress: 48, label: "9.7%" }],
            [{ text: "Logistics", sub: "3 teams", strong: true }, { text: "Hafsa Baig", avatar: "Hafsa Baig" }, "48", "11", "7", { progress: 73, label: "14.6%" }],
            [{ text: "Sales", sub: "2 teams", strong: true }, { text: "Kashan Ali", avatar: "Kashan Ali" }, "31", "6", "3", { progress: 48, label: "9.7%" }],
            [{ text: "Customer care", sub: "2 teams", strong: true }, { text: "Maha Rizvi", avatar: "Maha Rizvi" }, "24", "8", "5", { progress: 100, label: "20.8%" }],
            [{ text: "Finance", sub: "1 team", strong: true }, { text: "Areeba Khalid", avatar: "Areeba Khalid" }, "18", "2", "1", { progress: 28, label: "5.6%" }],
            [{ text: "Technology", sub: "2 teams", strong: true }, { text: "Saad Hameed", avatar: "Saad Hameed" }, "16", "4", "1", { progress: 31, label: "6.3%" }],
            [{ text: "People", sub: "1 team", strong: true }, { text: "Nadia Hussain", avatar: "Nadia Hussain" }, "8", "1", "0", { progress: 0, label: "0%" }],
            [{ text: "Leadership", sub: "1 team", strong: true }, { text: "Farah Qadir", avatar: "Farah Qadir" }, "7", "0", "0", { progress: 0, label: "0%" }],
          ],
        },
        footer: "8 departments · 214 people",
        aside: [
          {
            kind: "donut",
            title: "By location",
            center: "214",
            centerSub: "people",
            segments: [
              { label: "Lahore", value: 128, color: "#E5533D" },
              { label: "Karachi", value: 61, color: "#FFC857" },
              { label: "Remote", value: 25, color: "#9BA1B4" },
            ],
          },
          { kind: "callout", icon: "trend", title: "Customer care attrition is rising", body: "5 exits since August, most in their first six months.", action: "See exit reasons" },
        ],
      },
    },
    {
      caption: "Leave policy settings: yearly days, carry-over rules and who approves requests",
      flow: "settings",
      spec: {
        template: "detail",
        chrome: { kind: "app", nav: nav("Settings") },
        breadcrumb: ["Settings", "Leave", "Annual leave policy"],
        title: "Annual leave policy",
        subtitle: "Applies to 196 full-time employees",
        badge: { label: "Active", tone: "good" },
        actions: ["Discard", "Save changes"],
        tabs: { items: ["General", "Leave types", "Approvals", "Public holidays", "Notifications"], active: "Leave types" },
        main: [
          {
            kind: "form",
            title: "Entitlement",
            sub: "How many days people get and when they can use them.",
            fields: [
              { label: "Days per year", value: "20 days", half: true },
              { label: "Accrual", value: "Monthly · 1.67 days", type: "select", half: true },
              { label: "New joiners", value: "Can request after 3 months", type: "select", half: true },
              { label: "Minimum notice", value: "5 working days", type: "select", half: true },
              { label: "Carry over unused days", value: "Up to 5 days into next year, used by 31 March", type: "toggle", on: true },
            ],
          },
          {
            kind: "form",
            title: "Approvals",
            fields: [
              { label: "One approver", value: "Line manager approves, HR is told", type: "choice", on: true, half: true },
              { label: "Two approvers", value: "Line manager, then HR", type: "choice", half: true },
              { label: "Approve requests of one day or less automatically", value: "Saves managers a step for short requests", type: "toggle", on: true },
            ],
          },
        ],
        aside: [
          {
            kind: "fields",
            title: "Policy summary",
            fields: [
              { label: "Days per year", value: "20" },
              { label: "Carry over", value: "5 days" },
              { label: "Approvers", value: "1" },
              { label: "Last edited", value: "3 Nov" },
            ],
          },
          {
            kind: "list",
            title: "Who it applies to",
            items: [
              { icon: "users", title: "Full-time employees", sub: "196 people", badge: { label: "Included", tone: "good" } },
              { icon: "briefcase", title: "Contractors", sub: "18 people", badge: { label: "Excluded", tone: "neutral" } },
            ],
          },
          { kind: "note", title: "Change log", body: "Carry-over raised from 3 to 5 days after the October policy review.", author: "Nadia Hussain" },
        ],
      },
    },
  ],
};
