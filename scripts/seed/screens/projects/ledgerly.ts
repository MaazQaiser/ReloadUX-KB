import type { IconName } from "../templates/icons";
import type { Brand, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Ledgerly",
  mark: "stack",
  primary: "#3D35D6",
  onPrimary: "#FFFFFF",
  accent: "#C7F45E",
  ink: "#15132E",
  muted: "#6B6A85",
  canvas: "#F4F4F9",
  surface: "#FFFFFF",
  line: "#E6E5F0",
  sidebar: { bg: "#FFFFFF", ink: "#15132E", activeBg: "#ECEBFD", activeInk: "#3D35D6" },
  font: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  display: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  radius: 18,
};

const TABS: IconName[] = ["home", "chart", "wallet", "receipt", "user"];

export const ledgerly: ProjectScreens = {
  slug: "ledgerly",
  brand,
  screens: [
    {
      caption: "AI onboarding: a short chat sets up accounts, a budget and savings goals",
      flow: "onboarding",
      spec: {
        template: "mobile",
        backdrop: "radial-gradient(circle at 18% 8%,#5048E5 0%,#2B249A 42%,#15132E 100%)",
        headline: { eyebrow: "AI onboarding", title: "Set up in a two-minute chat, not a 12-step form", ink: "#FFFFFF" },
        phones: [
          {
            label: "Pick a focus",
            blocks: [
              { kind: "progress", step: 1, total: 4 },
              { kind: "title", eyebrow: "Hi, I'm Penny", title: "What should Ledgerly help with first?", body: "Answer a few questions and I'll fill in the forms for you." },
              {
                kind: "options",
                items: [
                  { icon: "wallet", title: "Stick to a monthly budget", sub: "See where your pay goes", selected: true },
                  { icon: "trend", title: "Save for something big", sub: "A holiday, a deposit, a wedding" },
                  { icon: "card", title: "Pay off a credit card", sub: "Plan payments that fit" },
                ],
              },
            ],
            footer: [{ kind: "cta", label: "Continue" }],
          },
          {
            label: "Chat with Penny",
            blocks: [
              { kind: "header", title: "Penny", sub: "Your setup assistant", back: true, action: "more" },
              {
                kind: "bubbles",
                messages: [
                  { from: "bot", text: "Nice. Roughly how much do you take home each month?" },
                  { from: "user", text: "About £2,400 after tax" },
                  { from: "bot", text: "Got it. Want me to connect your Northbank current account? It's read-only and you can disconnect any time." },
                  { from: "user", text: "Yes please" },
                  { from: "bot", text: "Connected. I found rent, a gym membership and three subscriptions, and added them to your plan." },
                ],
              },
            ],
            footer: [{ kind: "input", placeholder: "Message Penny", icon: "mic" }],
          },
          {
            label: "Your plan",
            blocks: [
              { kind: "title", eyebrow: "Your plan is ready", title: "£640 a month left to spend or save" },
              {
                kind: "goals",
                items: [
                  { label: "Holiday in Lisbon", value: 35, meta: "£420 of £1,200 · by July" },
                  { label: "Emergency fund", value: 60, meta: "£1,500 of £2,500" },
                  { label: "Clear the credit card", value: 20, meta: "£180 of £900 · £120 a month", color: "#F59E0B" },
                ],
              },
              { kind: "rows", items: [{ icon: "repeat", title: "3 subscriptions found", sub: "£38.97 a month", right: "Review" }] },
            ],
            footer: [{ kind: "cta", label: "Go to my dashboard" }],
          },
        ],
      },
    },
    {
      caption: "Money dashboard: what's left this month, weekly spending and recent payments",
      flow: "dashboard",
      spec: {
        template: "mobile",
        backdrop: "linear-gradient(155deg,#ECEBFD 0%,#F6FBE6 100%)",
        headline: { eyebrow: "Dashboard", title: "The whole month on one screen", ink: "#15132E" },
        phones: [
          {
            label: "Home",
            blocks: [
              { kind: "greeting", hello: "Good morning", name: "Amara Okoye" },
              {
                kind: "hero",
                label: "Left to spend this month",
                value: "£642.18",
                sub: "£1,758 of £2,400 spent · payday in 9 days",
                spark: [12, 18, 15, 22, 28, 26, 33, 31, 38, 42],
                chips: ["On track", "Rent paid"],
              },
              { kind: "section", title: "Goals", action: "See all" },
              { kind: "goals", items: [{ label: "Holiday in Lisbon", value: 42, meta: "£504 of £1,200 · by July" }] },
              { kind: "section", title: "Today" },
              { kind: "rows", items: [{ icon: "bag", title: "Greenleaf Market", sub: "Groceries · 8:14", right: "−£12.40" }] },
            ],
            tabbar: { items: TABS, active: 0 },
          },
          {
            label: "Spending",
            blocks: [
              { kind: "header", title: "Spending", sub: "This week · March", action: "calendar" },
              { kind: "chips", items: ["Week", "Month", "Year"], active: 0 },
              { kind: "bars", labels: ["M", "T", "W", "T", "F", "S", "S"], values: [24, 38, 18, 52, 31, 64, 22], active: 5 },
              { kind: "section", title: "By category" },
              {
                kind: "rows",
                items: [
                  { icon: "bag", title: "Groceries", sub: "12 payments", right: "£214.60", rightSub: "−8% vs Feb" },
                  { icon: "zap", title: "Eating out", sub: "9 payments", right: "£148.20", rightSub: "+21% vs Feb", tone: "warn" },
                  { icon: "truck", title: "Transport", sub: "Metro Rail", right: "£86.40", rightSub: "Same as Feb" },
                ],
              },
            ],
            tabbar: { items: TABS, active: 1 },
          },
          {
            label: "Payments",
            blocks: [
              { kind: "header", title: "Payments", action: "filter" },
              { kind: "input", placeholder: "Search payments" },
              { kind: "chips", items: ["All", "Income", "Bills", "Subscriptions"], active: 0 },
              { kind: "section", title: "Today" },
              {
                kind: "rows",
                items: [
                  { icon: "bag", title: "Greenleaf Market", sub: "Groceries", right: "−£12.40" },
                  { icon: "coin", title: "Brewhouse Coffee", sub: "Eating out", right: "−£3.60" },
                ],
              },
              { kind: "section", title: "Yesterday" },
              {
                kind: "rows",
                items: [
                  { icon: "briefcase", title: "Hartwell Studio", sub: "Salary", right: "+£2,400.00", tone: "good" },
                  { icon: "play", title: "Streamly", sub: "Subscription · monthly", right: "−£10.99" },
                ],
              },
            ],
            tabbar: { items: TABS, active: 3 },
          },
        ],
      },
    },
  ],
};
