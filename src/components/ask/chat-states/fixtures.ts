import { ERROR_COPY, newTurn, type Turn, type TurnErrorCode } from "../ask-events";
import { ADMITLY_BRIEF, ADMITLY_DETAIL, EDUCATION_LIST, FLUENTRY_CLIENT_SAFE, followUps, ONBOARDING_SCREENS, PROJECTS } from "./fixture-data";

/**
 * Every state of an Ask turn, as data, for the chat states page: the real
 * components render each one, so the page is a living spec for design review.
 * `now` places the waiting examples in time.
 */

export interface StateExample {
  id: string;
  title: string;
  /** What to look for, for the reviewer. */
  note: string;
  turn: Turn;
  /** For waiting examples: how long the wait is shown as, without the clock running. */
  waitMs?: number;
}

export interface StateGroup {
  id: string;
  title: string;
  description: string;
  examples: StateExample[];
}

const TURN_ID = "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10";

function done(id: string, question: string, now: number, overrides: Partial<Turn>): Turn {
  return { ...newTurn(id, question, [], now), state: "done", turnId: TURN_ID, preview: true, ...overrides };
}

function failed(id: string, question: string, now: number, code: TurnErrorCode, extra: Partial<Turn["error"]> = {}): Turn {
  return { ...newTurn(id, question, [], now), state: "error", error: { code, message: ERROR_COPY[code], ...extra } };
}

const waiting = (id: string, now: number, steps: string[]): Turn => ({
  ...newTurn(id, "Have we built any education platforms?", [], now),
  status: steps.at(-1),
  steps,
});

export function chatStateGroups(now: number): StateGroup[] {
  const education = "Have we built any education platforms?";
  return [
    {
      id: "waiting",
      title: "Waiting",
      description: "Real step names, never a spinner or skeleton. Nothing for the first 400 ms; steps and an estimate after 10 s.",
      examples: [
        {
          id: "wait-short",
          title: "Under 1 second",
          note: "Shows nothing yet: a flash of 'thinking' reads slower than none.",
          turn: waiting("wait-short", now, []),
          waitMs: 200,
        },
        {
          id: "wait-step",
          title: "1 to 10 seconds",
          note: "The current step with Pulse dots.",
          turn: waiting("wait-step", now, ["Reading the question", "Searching 11 projects"]),
          waitMs: 2_000,
        },
        {
          id: "wait-long",
          title: "Over 10 seconds",
          note: "Every step so far, an estimate, and how to stop.",
          turn: waiting("wait-long", now, ["Reading the question", "Searching projects", "Opening Admitly", "Checking who worked on it"]),
          waitMs: 14_000,
        },
      ],
    },
    {
      id: "verdicts",
      title: "Verdicts",
      description: "The verdict first, then the reply, the cards and where to go next.",
      examples: [
        {
          id: "yes",
          title: "Yes, with every match",
          note: "Done line, verdict, the brief (what was found, where to start, NDA), cards, See all in Projects, follow-ups.",
          turn: done("yes", education, now, {
            verdict: "yes",
            projects: [PROJECTS.shiftready, PROJECTS.fluentry, PROJECTS.admitly, PROJECTS.learnloop],
            records: [PROJECTS.shiftready, PROJECTS.fluentry, PROJECTS.admitly, PROJECTS.learnloop].map(({ slug, name }) => ({ slug, name })),
            blocks: [EDUCATION_LIST, followUps("Tell me everything about Shiftready", "Who worked on Shiftready?")],
            text: [
              "**4 education projects**, newest first.",
              "",
              "**Where to start.** Shiftready has the fullest record: the story, results in numbers, a client quote and screens. Omar Siddiqui led the design.",
              "",
              "**Worth knowing.** Fluentry is under NDA, so use its client-safe summary outside the team.",
            ].join("\n"),
          }),
        },
        {
          id: "partly",
          title: "Partly",
          note: "Which parts of the question the records cover (✓) and which they don't (✗). Never a percentage.",
          turn: done("partly", "Have we designed a learning app for kids?", now, {
            verdict: "partly",
            criteria: [
              { label: "education", met: true },
              { label: "kids", met: false },
            ],
            projects: [PROJECTS.admitly, PROJECTS.learnloop].map((project) => ({ ...project, why: `${project.why} Nothing in it mentions “kids”.` })),
            records: [PROJECTS.admitly, PROJECTS.learnloop].map(({ slug, name }) => ({ slug, name })),
            blocks: [{ kind: "project_list", slugs: ["admitly", "learnloop"], total: 2 }, followUps("Have we built any education projects?")],
            text: [
              "**We've built 2 education projects, but none of the records mention “kids”.**",
              "",
              "**Who to ask.** The lead designers: Sara Malik (Admitly) and Ayesha Noor (Learnloop).",
            ].join("\n"),
          }),
        },
        {
          id: "no",
          title: "No, with the closest match",
          note: "Its own layout: the closest match labelled as such, what it covers and doesn't, what was searched, rephrase chips.",
          turn: done("no", "Have we built a VR game?", now, {
            verdict: "no",
            projects: [PROJECTS.questline],
            records: [{ slug: "questline", name: "Questline" }],
            blocks: [
              { kind: "project_list", heading: "Closest match", slugs: ["questline"], total: 1 },
              { kind: "closest_match", slug: "questline", name: "Questline", covers: ["game"], missing: ["VR"] },
              { kind: "search_scope", terms: ["VR", "game"], checked: 11 },
              followUps("Tell me everything about Questline", "Have we built any gaming projects?"),
            ],
            text: [
              "**Nothing we've built matches “VR game”.**",
              "",
              "The closest is **Questline**, which mentions “game”, but nothing in its record mentions “VR”.",
              "",
              "**Who to ask.** Hamza Tariq led Questline's design.",
            ].join("\n"),
          }),
        },
        {
          id: "zero",
          title: "Nothing matches",
          note: "No guess: says what was searched and offers questions the library can answer.",
          turn: done("zero", "What is our office wifi password?", now, {
            blocks: [
              { kind: "search_scope", terms: ["office", "wifi", "password"], checked: 11 },
              followUps("Have we built any education projects?", "Have we built any healthcare projects?"),
            ],
            text: [
              "**Nothing we've built matches “office wifi password”**, and nothing comes close.",
              "",
              "I only know reloadux's past projects: what we built, for whom, who worked on them and where the files are.",
            ].join("\n"),
          }),
        },
      ],
    },
    {
      id: "project",
      title: "One project",
      description: "Everything about a project, client-safe text, and a question back when 'it' could mean several.",
      examples: [
        {
          id: "brief",
          title: "Everything about a project",
          note: "Brief, scope, what we built, the team by role, links with copy, screens, and a logged gap.",
          turn: done("brief", "Tell me everything about Admitly", now, {
            records: [{ slug: "admitly", name: "Admitly" }],
            blocks: [ADMITLY_BRIEF, ...ADMITLY_DETAIL, followUps("Share the links for Admitly", "Have we built other education projects?")],
            text: [
              "**Admitly**: an education web app and dashboard for Northgate University (fictional), delivered in June 2025 after 24 weeks.",
              "",
              "**At a glance**",
              "• For an international applicant and an admissions officer",
              "• 9 people, from research to front-end code",
              "• 4 flows and 3 screens on file",
              "• Results: 62% fewer status emails and 2 more",
              "",
              "**Who to ask.** Sara Malik led the design, with Hamza Tariq.",
              "",
              "Everything on record is below: the screens, the scope, the work, the team and the files.",
            ].join("\n"),
          }),
        },
        {
          id: "client-safe",
          title: "Client-safe text",
          note: "The public summary only, labelled; Copy copies just this.",
          turn: done("client-safe", "Give me client-safe text for Fluentry", now, {
            records: [{ slug: "fluentry", name: "Fluentry" }],
            blocks: [FLUENTRY_CLIENT_SAFE],
            text: [
              "**Fluentry, ready to share.** The summary below leaves out the client's name and anything under NDA.",
              "",
              "Read it once before it goes into a proposal.",
            ].join("\n"),
          }),
        },
        {
          id: "screens",
          title: "Screens across projects",
          note: "A screens question gets screens: each opens full size, names its project (opens the panel) and is marked when under NDA.",
          turn: done("screens", "Show me onboarding screens", now, {
            records: [
              { slug: "ledgerly", name: "Ledgerly" },
              { slug: "admitly", name: "Admitly" },
              { slug: "fluentry", name: "Fluentry" },
              { slug: "calmly-care", name: "Calmly Care" },
            ],
            blocks: [ONBOARDING_SCREENS, followUps("Tell me everything about Ledgerly", "Who worked on Ledgerly?")],
            text: [
              "**4 onboarding screens**, from Ledgerly, Admitly, Fluentry and Calmly Care.",
              "",
              "**Worth knowing.** Fluentry and Calmly Care are under NDA, so keep their screens inside the team.",
              "",
              "Click any screen to see it full size.",
            ].join("\n"),
          }),
        },
        {
          id: "choices",
          title: "Which project?",
          note: "One question back; the choices sit in the composer as chips (see Composer below).",
          turn: done("choices", "Tell me everything about it", now, {
            blocks: [
              {
                kind: "choices",
                prompt: "Which project do you mean?",
                options: ["Shiftready", "Fluentry", "Admitly"].map((name) => ({ label: name, question: `Tell me everything about ${name}` })),
              },
            ],
            text: "**Which project do you mean?** Pick one below, or type its name.",
          }),
        },
      ],
    },
    {
      id: "failures",
      title: "Failures",
      description: "What happened in plain words, that nothing was lost, and the way back.",
      examples: [
        { id: "network", title: "Network", note: "Try again re-asks with the same history.", turn: failed("network", education, now, "network") },
        { id: "offline", title: "Offline", note: "The composer says so too.", turn: failed("offline", education, now, "offline") },
        { id: "server", title: "Server error", note: "Reassuring, safe to try again.", turn: failed("server", education, now, "server") },
        {
          id: "rate",
          title: "Rate limited",
          note: "Counts down from the server's Retry-After.",
          turn: failed("rate", education, now, "rate_limited", { retryAt: now + 12_000 }),
        },
        { id: "refused", title: "Refused", note: "Suggests rephrasing.", turn: failed("refused", education, now, "refused") },
        { id: "incomplete", title: "Cut off", note: "The stream ended before the answer finished.", turn: failed("incomplete", education, now, "incomplete") },
        { id: "session", title: "Signed out", note: "No Try again: reloading is the way back.", turn: failed("session", education, now, "unauthenticated") },
        { id: "stopped", title: "Stopped", note: "Esc or Stop.", turn: { ...newTurn("stopped", education, [], now), state: "stopped" } },
      ],
    },
  ];
}
