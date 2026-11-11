/**
 * Guided tours: a persona's questions, played on the Ask screen so anyone can
 * watch the whole conversation without typing. Answers come live from the
 * records (the preview rules, so a tour plays the same way every time); only
 * a step marked `simulate` rehearses a failure, and its caption says so.
 */

export type TourAction =
  /** Types the question into the composer as the persona would, then sends it. */
  | { kind: "type"; question: string; simulate?: "network" }
  /** Presses a choice chip or a follow-up the last answer offered; types the question instead if it isn't offered. */
  | { kind: "click"; from: "choices" | "follow_ups"; label: string; question: string };

export interface TourStep {
  id: string;
  action: TourAction;
  /** What this step shows, under the step count. */
  caption: string;
  /** Its line in the finish card's list of what you saw. */
  saw: string;
}

export interface TourScript {
  id: string;
  title: string;
  persona: { name: string; role: string };
  /** The situation, shown before the first question. */
  intro: string;
  /** Roughly how long a full run takes, for the welcome tag. */
  minutes: number;
  /** The end card's line under its heading: what the run covered. */
  outro: string;
  steps: readonly TourStep[];
}

export const SEHAR_JOURNEY: TourScript = {
  id: "sehar",
  title: "Sehar's journey",
  persona: { name: "Sehar Khan", role: "Sales" },
  intro: "Sehar has a call with an edtech founder in 15 minutes. She checks what we've built before she joins.",
  minutes: 2,
  outro: "10 questions, every kind of answer, all from our project records.",
  steps: [
    {
      id: "list",
      action: { kind: "type", question: "Have we built any education platforms?" },
      caption: "A yes/no question gets the verdict first, then every match.",
      saw: "Yes, with every matching project",
    },
    {
      id: "which",
      action: { kind: "type", question: "Tell me everything about it" },
      caption: "“It” could mean 4 projects, so it asks back instead of guessing.",
      saw: "A question back when “it” is unclear",
    },
    {
      id: "brief",
      action: { kind: "click", from: "choices", label: "Admitly", question: "Tell me everything about Admitly" },
      caption: "One tap answers. Everything about a project, in one place.",
      saw: "Everything about one project",
    },
    {
      id: "team",
      action: { kind: "type", question: "What did we build, and who worked on it?" },
      caption: "“It” now means Admitly, the project just shown.",
      saw: "What we built and who worked on it",
    },
    {
      id: "links",
      action: { kind: "click", from: "follow_ups", label: "Share the links for Admitly", question: "Share the links for Admitly" },
      caption: "Follow-ups fit the answer, never more than 3.",
      saw: "Links, each ready to copy",
    },
    {
      id: "screens",
      action: { kind: "type", question: "Show me onboarding screens from education apps" },
      caption: "Screens for the deck: each opens full size, and NDA ones are marked.",
      saw: "Screens across projects, ready for a deck",
    },
    {
      id: "client-safe",
      action: { kind: "type", question: "I need client-safe text about Fluentry for a proposal." },
      caption: "An NDA project: only the public summary, ready to paste.",
      saw: "Client-safe text for an NDA project",
    },
    {
      id: "partly",
      action: { kind: "type", question: "Have we designed a learning app for kids?" },
      caption: "Partly shows what's covered and what isn't, never a percentage.",
      saw: "Partly, with what is and isn't covered",
    },
    {
      id: "no",
      action: { kind: "type", question: "Have we built a VR game?" },
      caption: "No is a designed answer: the closest match and the gap.",
      saw: "No, with the closest match",
    },
    {
      id: "retry",
      action: { kind: "type", question: "Which projects did Ayesha Noor work on?", simulate: "network" },
      caption: "Simulated: the connection drops. Nothing is lost, and Try again asks again.",
      saw: "A dropped connection, and Try again",
    },
    {
      id: "out-of-scope",
      action: { kind: "type", question: "What is our office wifi password?" },
      caption: "Out of scope: it says what it searched and doesn't guess.",
      saw: "Nothing matches, without a guess",
    },
  ],
};

/** A product designer's journey: screens first, then the project, the people and the files behind them. */
export const ALI_JOURNEY: TourScript = {
  id: "ali",
  title: "Ali's journey",
  persona: { name: "Ali Haider", role: "Product designer" },
  intro: "Ali is starting a healthcare onboarding project. Before he sketches anything, he looks at what we've already designed.",
  minutes: 2,
  outro: "8 questions, from screens to the people and files behind them, all from our project records.",
  steps: [
    {
      id: "healthcare-screens",
      action: { kind: "type", question: "Show me onboarding screens from healthcare apps" },
      caption: "A screens question gets screens, not a list of projects. NDA ones are marked.",
      saw: "Screens for one industry and flow",
    },
    {
      id: "all-screens",
      action: { kind: "type", question: "Show me onboarding screens" },
      caption: "Every industry at once, each screen opening full size, with the way into the visual library.",
      saw: "Screens across every industry",
    },
    {
      id: "open-project",
      action: { kind: "click", from: "follow_ups", label: "Tell me everything about Fluentry", question: "Tell me everything about Fluentry" },
      caption: "Each screen leads to its project: everything about it, screens straight after the summary.",
      saw: "Everything about the project behind a screen",
    },
    {
      id: "team",
      action: { kind: "type", question: "Who worked on it?" },
      caption: "“It” is the project just opened: the team, role by role, so he knows whom to ask.",
      saw: "Who to ask about the work",
    },
    {
      id: "files",
      action: { kind: "click", from: "follow_ups", label: "Share the links for Fluentry", question: "Share the links for Fluentry" },
      caption: "The Figma files, prototype and live product, each ready to copy.",
      saw: "The Figma files and prototype",
    },
    {
      id: "pattern",
      action: { kind: "type", question: "Have we built any AI onboarding?" },
      caption: "A design pattern as a question: every project that used it.",
      saw: "Projects by design pattern",
    },
    {
      id: "typo",
      action: { kind: "type", question: "What was in Ledgerley?" },
      caption: "A typo in a name gets “Did you mean”, not a dead end.",
      saw: "“Did you mean” for a misspelt name",
    },
    {
      id: "no-screens",
      action: { kind: "type", question: "Show me checkout screens from healthcare apps" },
      caption: "When no screen matches, it says so and offers the projects instead.",
      saw: "No matching screens, without a guess",
    },
  ],
};

export const TOURS: readonly TourScript[] = [SEHAR_JOURNEY, ALI_JOURNEY];
