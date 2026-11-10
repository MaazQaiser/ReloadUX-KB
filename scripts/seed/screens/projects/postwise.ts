import type { Brand, NavSpec, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Postwise",
  mark: "spark",
  primary: "#7C5CFF",
  onPrimary: "#FFFFFF",
  accent: "#FF5FA2",
  ink: "#F4F3FA",
  muted: "#9A98AE",
  canvas: "#0F0E14",
  surface: "#17161F",
  line: "#272531",
  sidebar: { bg: "#0B0A10", ink: "#E8E6F3", activeBg: "#1F1D2A", activeInk: "#FFFFFF" },
  font: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
  display: '"Avenir Next", system-ui, sans-serif',
  radius: 14,
  dark: true,
};

const nav = (active: string): NavSpec => ({
  items: [
    { icon: "home", label: "Home" },
    { icon: "sparkle", label: "Compose" },
    { icon: "calendar", label: "Calendar", count: 9 },
    { icon: "image", label: "Library" },
    { icon: "chart", label: "Analytics" },
    { icon: "layers", label: "Brand kit" },
    { icon: "settings", label: "Settings" },
  ],
  active,
  workspace: "Juniper Coffee",
  user: { name: "Leah Park", role: "Social lead · Fernhill" },
  search: "Search posts, assets and campaigns",
});

export const postwise: ProjectScreens = {
  slug: "postwise",
  brand,
  screens: [
    {
      caption: "Post composer: the agent turns one brief into drafts sized and scheduled for each channel",
      flow: "content_creation",
      spec: {
        template: "chatbot",
        nav: nav("Compose"),
        header: { title: "Spring menu launch", sub: "Brief · Juniper Coffee · 3 channels", badge: { label: "Agent working", tone: "brand" } },
        messages: [
          {
            from: "user",
            text: "Launch our spring menu next Tuesday. Lead with the lavender oat latte, keep it friendly, and send people to the app for 20% off this week.",
          },
          {
            from: "steps",
            title: "Postwise is drafting",
            items: [
              { label: "Read the brand kit: tone, colours, logo", state: "done" },
              { label: "Wrote three drafts, one per channel", state: "done" },
              { label: "Resized the hero image to 4:5, 1:1 and 16:9", state: "done" },
              { label: "Picking times from last month's engagement", state: "running" },
              { label: "Add alt text to every image", state: "todo" },
            ],
          },
          {
            from: "bot",
            text: "Here are three drafts. LinkedIn tells the story of the team behind the menu, and Instagram puts the offer in the first line.",
          },
        ],
        chips: ["Make it shorter", "More playful", "Add a second image"],
        composer: "Ask Postwise to change something",
        panel: {
          kind: "canvas",
          title: "Drafts",
          tabs: ["All channels", "Instagram", "LinkedIn", "X"],
          posts: [
            {
              channel: "Instagram",
              handle: "@junipercoffee",
              text: "Spring just got softer. Our lavender oat latte is back with four new seasonal drinks, and it's 20% off in the app all week.",
              poster: { headline: "Lavender oat latte is back", background: "linear-gradient(160deg,#D9C8FF,#7C5CFF)", ink: "#FFFFFF" },
              ratio: "4:5",
              badge: { label: "Ready", tone: "good" },
            },
            {
              channel: "LinkedIn",
              handle: "Juniper Coffee",
              text: "Six months, 40 test batches and one very opinionated barista team. Meet the people behind our spring menu, launching Tuesday.",
              poster: { headline: "Meet the spring menu team", background: "linear-gradient(160deg,#FFE1C7,#FF8A5B)", ink: "#3A1A0B" },
              ratio: "1:1",
              badge: { label: "Ready", tone: "good" },
            },
            {
              channel: "X",
              handle: "@junipercoffee",
              text: "New spring menu drops Tuesday: lavender oat latte, honey cold foam and 20% off in the app all week.",
              poster: { headline: "Spring menu · Tue", background: "linear-gradient(160deg,#B6F0D9,#2BB58C)", ink: "#05291C" },
              ratio: "16:9",
              badge: { label: "Needs review", tone: "warn" },
            },
          ],
          schedule: [
            { label: "Publish", value: "Tue 18 Mar · 8:30 AM" },
            { label: "Times", value: "Best slot per channel" },
          ],
        },
      },
    },
    {
      caption: "Content dashboard: reach, engagement and the posts scheduled this week",
      flow: "dashboard",
      spec: {
        template: "dashboard",
        nav: nav("Home"),
        title: "Juniper Coffee",
        subtitle: "Last 30 days · Instagram, LinkedIn and X",
        actions: ["Export report", "New post"],
        kpis: [
          { label: "Posts published", value: "48", delta: "+12 vs last month", icon: "send", spark: [2, 3, 2, 4, 3, 5, 4, 6] },
          { label: "Reach", value: "182.4k", delta: "+18%", icon: "eye", spark: [90, 110, 105, 130, 142, 150, 168, 182] },
          { label: "Engagement rate", value: "4.9%", delta: "+0.6 pts", icon: "heart", spark: [3.9, 4.1, 4.0, 4.4, 4.3, 4.6, 4.8, 4.9] },
          { label: "Time saved by the agent", value: "26 h", delta: "this month", tone: "info", icon: "clock" },
        ],
        main: {
          kind: "chart",
          chart: {
            title: "Engagement",
            subtitle: "Likes, comments, shares and saves",
            kind: "area",
            labels: ["Feb 17", "Feb 20", "Feb 23", "Feb 26", "Mar 1", "Mar 4", "Mar 7", "Mar 10", "Mar 13", "Mar 16"],
            series: [
              { name: "This period", values: [620, 740, 690, 910, 860, 1120, 1040, 1290, 1210, 1460] },
              { name: "Previous period", values: [540, 600, 580, 640, 700, 690, 760, 780, 820, 850] },
            ],
            ranges: ["7 days", "30 days"],
          },
        },
        side: {
          kind: "list",
          title: "Scheduled this week",
          action: "Calendar",
          items: [
            { icon: "image", title: "Lavender oat latte is back", sub: "Instagram · Tue 8:30 AM", badge: { label: "Scheduled", tone: "info" } },
            { icon: "users", title: "Meet the spring menu team", sub: "LinkedIn · Tue 11:00 AM", badge: { label: "Scheduled", tone: "info" } },
            { icon: "send", title: "Spring menu · Tue", sub: "X · Tue 12:15 PM", badge: { label: "Needs review", tone: "warn" } },
            { icon: "video", title: "Behind the bar: cold foam", sub: "Instagram · Thu 5:00 PM", badge: { label: "Draft", tone: "neutral" } },
          ],
        },
        bottom: [
          {
            kind: "table",
            table: {
              title: "Top posts",
              columns: ["Post", "Channel", "Reach", "Engagement", "Saves"],
              numeric: [2, 3, 4],
              rows: [
                [{ text: "Winter menu: last call", sub: "Published 2 Mar", icon: "image" }, "Instagram", "24.8k", "7.2%", "1,104"],
                [{ text: "How we roast on Mondays", sub: "Published 26 Feb", icon: "video" }, "Instagram", "19.1k", "6.4%", "862"],
                [{ text: "Our first B Corp year", sub: "Published 21 Feb", icon: "file" }, "LinkedIn", "12.6k", "5.1%", "214"],
              ],
            },
          },
        ],
      },
    },
  ],
};
