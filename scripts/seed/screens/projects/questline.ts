import type { Brand, ProjectScreens } from "../types";

const brand: Brand = {
  name: "Questline",
  mark: "crest",
  primary: "#E0457B",
  onPrimary: "#FFFFFF",
  accent: "#FFB547",
  ink: "#F4EEFF",
  muted: "#A79FC2",
  canvas: "#120C26",
  surface: "#1C1438",
  line: "#2E2550",
  sidebar: { bg: "#160F2E", ink: "#FFFFFF", activeBg: "#2E2550", activeInk: "#FFFFFF" },
  font: '"Avenir Next", system-ui, sans-serif',
  display: 'QL, Futura, sans-serif',
  radius: 14,
  dark: true,
};

export const questline: ProjectScreens = {
  slug: "questline",
  brand,
  screens: [
    {
      caption: "Questline brand identity: logo, colour system, type and icons",
      spec: {
        template: "board",
        kind: "Brand identity",
        version: "v1.0",
        dark: true,
        colors: [
          { name: "Night", hex: "#160F2E", ink: "#FFFFFF" },
          { name: "Ember", hex: "#E0457B", ink: "#FFFFFF" },
          { name: "Amber", hex: "#FFB547", ink: "#160F2E" },
          { name: "Dusk", hex: "#3A1C5C", ink: "#FFFFFF" },
          { name: "Mist", hex: "#F4EEFF", ink: "#160F2E" },
        ],
        type: {
          family: "Futura Condensed and Avenir Next",
          display: brand.display,
          scale: [
            { label: "Display", size: 34, weight: 800, text: "THE EMBER PASS" },
            { label: "Heading", size: 24, weight: 700, text: "CHAPTER 3 UNLOCKED" },
            { label: "Body", size: 15, weight: 500, text: "Cross the pass before nightfall." },
            { label: "Label", size: 12, weight: 700, text: "LEVEL 24 · 68% TO NEXT" },
          ],
        },
        showcase: { kind: "identity", icons: ["sword", "gem", "map", "coin", "shield", "star", "bolt", "flag"] },
      },
    },
    {
      caption: "Questline game screen: the quest map with the new brand applied",
      spec: {
        template: "game",
        chapter: {
          number: 3,
          name: "The Ember Pass",
          blurb: "Cross the mountain pass before nightfall. Three quests, one hidden shrine and a dragon who does not like visitors.",
        },
        player: { name: "Nightfox", level: 24, xp: 68 },
        currencies: [
          { icon: "gem", value: "1,240" },
          { icon: "coin", value: "38.5k" },
          { icon: "bolt", value: "24/30" },
        ],
        quests: [
          { name: "Foothill Camp", state: "done", stars: 3 },
          { name: "Old Watchtower", state: "done", stars: 3 },
          { name: "Whispering Bridge", state: "done", stars: 2 },
          { name: "Ember Gate", state: "current" },
          { name: "Ash Hollow", state: "locked" },
          { name: "Shrine of Cinders", state: "locked" },
          { name: "Dragon's Rest", state: "locked" },
        ],
        party: ["Nightfox", "Rowan Vale", "Kit Ember"],
      },
    },
  ],
};
