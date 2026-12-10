/**
 * Controlled tag lists. Records store the key; the label is what people see.
 * Labels follow SPEC.md wording. Phase 6 moves these to a database table
 * seeded from here, so admins can add values in Settings.
 */

/** Logged as the turn's only tool when a saved answer is replayed instead of asking again. */
export const CACHE_TOOL = "cache";

/** The Neon Object Storage bucket for uploaded screenshots; declared in neon.ts. */
export const UPLOADS_BUCKET = "uploads";

/** A non-empty tuple of keys, as z.enum() needs, plus the label for each key. */
export interface TagList<K extends string> {
  keys: readonly [K, ...K[]];
  labels: Readonly<Record<K, string>>;
}

function tagList<const K extends string>(labels: Record<K, string>): TagList<K> {
  // Safe: K is exactly the object's own string keys, and string keys keep insertion order.
  const keys = Object.keys(labels) as [K, ...K[]];
  return { keys, labels };
}

export const INDUSTRY = tagList({
  healthcare: "healthcare",
  fintech: "fintech",
  saas: "SaaS",
  hr: "HR",
  marketing: "marketing",
  ecommerce: "e-commerce",
  education: "education",
  legal: "legal",
  gaming: "gaming",
  other: "other",
});

export const PROJECT_STATUS = tagList({
  ongoing: "ongoing",
  delivered: "delivered",
  paused: "paused",
  cancelled: "cancelled",
});

/** Whether the work was for a client or for reloadux itself (SPEC.md decisions log, 2026-11-24). */
export const PROJECT_NATURE = tagList({
  client: "client",
  internal: "internal",
});

export const PRODUCT_TYPE = tagList({
  website: "website",
  web_app: "web app",
  mobile_app_ios: "mobile app iOS",
  mobile_app_android: "mobile app Android",
  cross_platform_app: "cross-platform app",
  dashboard: "dashboard",
  design_system: "design system",
  branding_only: "branding only",
});

export const SERVICE = tagList({
  research: "research",
  ux_audit: "UX audit",
  ux_ui_design: "UX/UI design",
  redesign: "redesign",
  branding: "branding",
  prototyping: "prototyping",
  usability_testing: "usability testing",
  dev_handoff: "dev handoff",
  front_end_code: "front-end code",
});

/** A project's link fields, in the order the record shows them, with the name each group goes by. */
export const LINK_GROUPS = [
  ["figma_files", "Figma"],
  ["prototype_url", "Prototype"],
  ["live_url", "Live"],
  ["case_study_url", "Case study"],
  ["drive_folder", "Drive"],
] as const;

export type LinkField = (typeof LINK_GROUPS)[number][0];

// Where you can see the thing itself, then its prototype, then its design.
const SEE_IT = ["live_url", "prototype_url", "figma_files"] as const;

/**
 * Which of a project's links a product type or service tag opens, in order of preference: the work the
 * tag names. A tag with none of these links, or one added in Settings, stays a plain tag.
 */
export const TAG_LINK_KINDS: Readonly<Record<string, readonly LinkField[]>> = {
  website: SEE_IT,
  web_app: SEE_IT,
  mobile_app_ios: SEE_IT,
  mobile_app_android: SEE_IT,
  cross_platform_app: SEE_IT,
  dashboard: SEE_IT,
  design_system: ["figma_files"],
  branding_only: ["figma_files", "case_study_url"],
  research: ["drive_folder", "case_study_url"],
  ux_audit: ["drive_folder", "case_study_url"],
  ux_ui_design: ["figma_files"],
  redesign: ["figma_files"],
  branding: ["figma_files"],
  prototyping: ["prototype_url"],
  usability_testing: ["drive_folder", "case_study_url"],
  dev_handoff: ["figma_files"],
  front_end_code: ["live_url"],
} satisfies Partial<Record<(typeof PRODUCT_TYPE.keys)[number] | (typeof SERVICE.keys)[number], readonly LinkField[]>>;

export const AI_FEATURE = tagList({
  chatbot: "chatbot",
  conversational_ai: "conversational AI",
  agentic_workflow: "agentic workflow",
  ai_onboarding: "AI onboarding",
  content_generation: "content generation",
  recommendations: "recommendations",
  ai_search: "AI search",
  none: "none",
});

export const FLOW = tagList({
  onboarding: "onboarding",
  signup: "signup",
  content_creation: "posting / content creation",
  checkout: "checkout",
  dashboard: "dashboard",
  settings: "settings",
  booking: "booking",
  messaging: "messaging",
  reporting: "reporting",
});

/**
 * How a tag reads inside a sentence, where its label doesn't (docs/voice/answer-persona.md §5):
 * "an iOS app", "projects with a chatbot", "content creation flows". Others read as their label.
 */
export const SPOKEN_TAGS = {
  product_types: { mobile_app_ios: "iOS app", mobile_app_android: "Android app", branding_only: "brand identity" },
  services: { ux_audit: "a UX audit", redesign: "a redesign" },
  ai_features: { chatbot: "a chatbot", agentic_workflow: "agentic workflows" },
  flows: { content_creation: "content creation" },
} as const satisfies {
  product_types: Partial<Record<(typeof PRODUCT_TYPE.keys)[number], string>>;
  services: Partial<Record<(typeof SERVICE.keys)[number], string>>;
  ai_features: Partial<Record<(typeof AI_FEATURE.keys)[number], string>>;
  flows: Partial<Record<(typeof FLOW.keys)[number], string>>;
};

/** Services in the order a project runs through them, for "our part ran from research to front-end code". */
export const SERVICE_ORDER = [
  "research",
  "ux_audit",
  "branding",
  "ux_ui_design",
  "redesign",
  "prototyping",
  "usability_testing",
  "dev_handoff",
  "front_end_code",
] as const satisfies readonly (typeof SERVICE.keys)[number][];

/** Who the product sells to or serves (SPEC.md decisions log, 2026-10-27). */
export const BUSINESS_MODEL = tagList({
  b2b: "B2B",
  b2c: "B2C",
  b2b2c: "B2B2C",
  internal_tool: "internal tool",
});

/** Personas are short ("Finance lead at a mid-size firm"); a handful is plenty to describe the audience. */
export const MAX_PERSONAS = 10;

/**
 * Roles on a project's team beyond its designers and account manager, so
 * "who was the delivery lead?" is an exact lookup (SPEC.md decisions log, 2026-11-06).
 * Ordered as the team is listed: delivery and product first, then design research, then engineering.
 */
export const TEAM_ROLE = tagList({
  delivery_lead: "delivery lead",
  product_manager: "product manager",
  ux_researcher: "UX researcher",
  front_end_developer: "front-end developer",
  mobile_developer: "mobile developer",
  back_end_developer: "back-end developer",
  qa_engineer: "QA engineer",
});

/** A team rarely tops a dozen; 30 leaves room without letting a bad import run away. */
export const MAX_TEAM_MEMBERS = 30;

export const PERSON_ROLE = tagList({
  designer: "designer",
  account_manager: "account manager",
  ...TEAM_ROLE.labels,
});

export const REVIEW_STATUS = tagList({
  draft: "draft",
  approved: "approved",
});

/** Where a project record came from; Ask shows this as a Mock / Notion / Sheet pill. */
export const PROJECT_SOURCE = tagList({
  mock: "Mock",
  notion: "Notion",
  sheet: "Sheet",
});

/**
 * Ordered from least to most access; see hasRole(). Anyone with a verified
 * Google account can sign in, but starts as "pending" with no access until an
 * admin approves them (SPEC.md decisions log, 2026-10-13).
 */
export const USER_ROLE = tagList({
  pending: "pending approval",
  viewer: "viewer",
  editor: "editor",
  admin: "admin",
});

/** "__session" is the one cookie name Firebase Hosting forwards, so keep it if hosting changes. */
export const SESSION_COOKIE_NAME = "__session";

/** Where Notion sends an admin back after they approve access; registered on the Notion connection. */
/**
 * Notion "Platform/ Technology" values that name a product type outright, keyed lower-case.
 * "Mob App" never says iOS or Android, so it counts as cross-platform (import decision, 2026-11-16).
 */
export const NOTION_PLATFORM_PRODUCT_TYPES = {
  "mob app": "cross_platform_app",
} as const satisfies Record<string, (typeof PRODUCT_TYPE.keys)[number]>;

export const NOTION_CALLBACK_PATH = "/api/notion/callback";
/** Holds the OAuth `state` between leaving for Notion and coming back, so a forged callback is refused. */
export const NOTION_OAUTH_STATE_COOKIE = "notion_oauth_state";
/** Time allowed to finish approving in Notion. */
export const NOTION_OAUTH_STATE_MAX_AGE_SECONDS = 600;
/** Outcomes the callback reports to Settings in `?notion=`. */
export const NOTION_CONNECT_OUTCOMES = ["connected", "denied", "invalid_state", "failed", "not_configured"] as const;
export type NotionConnectOutcome = (typeof NOTION_CONNECT_OUTCOMES)[number];

/** Where Google sends an admin back after they approve access; registered on the Google OAuth client. */
export const GOOGLE_CALLBACK_PATH = "/api/google/callback";
/** Holds the OAuth `state` between leaving for Google and coming back, so a forged callback is refused. */
export const GOOGLE_OAUTH_STATE_COOKIE = "google_oauth_state";
/** Time allowed to finish approving in Google. */
export const GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS = 600;
/**
 * Outcomes the callback reports to Settings in `?google=`. "missing_scope":
 * Google lets people untick the Sheets permission, and without it the import can't read anything.
 */
export const GOOGLE_CONNECT_OUTCOMES = ["connected", "denied", "invalid_state", "missing_scope", "failed", "not_configured"] as const;
export type GoogleConnectOutcome = (typeof GOOGLE_CONNECT_OUTCOMES)[number];

/**
 * Spellings imports use for someone the library has under a fuller name, keyed
 * lower-case: the name they mean. Added when two entries turn out to be one person.
 */
export const PERSON_NAME_ALIASES: Readonly<Record<string, string>> = {
  ayan: "Ayaan Ali",
};

/** Slugs that would collide with routes under /projects (the form and the library tabs). */
export const RESERVED_PROJECT_SLUGS: readonly string[] = ["new", "visuals", "drafts", "review"];

/** How an answer opens (SPEC.md answer rule 1): "partly" means similar but not exact. */
export const ANSWER_VERDICT = tagList({
  yes: "Yes",
  partly: "Partly",
  no: "No",
});

/**
 * Shown on the empty Ask screen so people see the kinds of question that
 * work: matching ("have we…?") and lists (AI-native research rule 7: 3–5 broad starters).
 */
// One of each kind of question SPEC names (matching, a project or person, lists and screens), plus a No.
export const STARTER_QUESTIONS: readonly string[] = [
  "Have we built any education platforms?",
  "Have we done a healthcare chatbot?",
  "Show me onboarding screens from healthcare apps",
  "Which projects did Sara Malik lead?",
  "Have we built a VR game?",
];

/** Long enough for a pasted brief, short enough to keep a single turn cheap. */
export const MAX_QUESTION_LENGTH = 1000;

/** Questions one person can ask per minute (CLAUDE.md: rate limit the agent per user). */
export const ASK_RATE_LIMIT = { perMinute: 12 } as const;

/**
 * The sheet import from Settings. A run "running" longer than staleAfterMs is
 * taken to have died with the server; preview and import are each limited per admin.
 * Progress is saved at most once per progressWriteMs, and a tab following a run it
 * didn't start asks for it every pollMs.
 */
/**
 * The shared library data pages cache (projects, people, tags, visuals). Writes
 * made through the app clear their tag at once; the 5-minute ceiling covers
 * writes that can't reach this server's cache: the CLI imports and other
 * servers (staging) on the same database. `stale` is how long a browser reuses
 * a page before asking again.
 */
export const LIBRARY_CACHE_TAGS = {
  projects: "library:projects",
  people: "library:people",
  tags: "library:tags",
  visuals: "library:visuals",
} as const;
export type LibraryCacheTag = keyof typeof LIBRARY_CACHE_TAGS;
export const LIBRARY_CACHE_LIFE = { stale: 30, revalidate: 300, expire: 300 } as const;

export const SHEET_SYNC = { staleAfterMs: 30 * 60_000, perMinute: 4, progressWriteMs: 1000, pollMs: 2000 } as const;
/** Questions one person can ask in any 24 hours: a cost ceiling no real working day reaches. */
export const ASK_DAILY_LIMIT = 200;
/** Header on a 429 that says the daily limit, not the per-minute one, was hit. */
export const ASK_LIMIT_HEADER = "x-ask-limit";

/** Earlier turns sent with a question so follow-ups like "who designed it?" make sense. */
export const MAX_HISTORY_TURNS = 4;
/** An earlier answer is trimmed to this before it's sent back as context. */
export const MAX_HISTORY_ANSWER_LENGTH = 4000;
/** Projects an earlier turn showed, sent back so "who worked on it?" knows what "it" is. */
export const MAX_HISTORY_PROJECTS = 5;
/** Follow-up questions offered after an answer: a few specific ones beat a menu (AI-native research §4.3). */
export const MAX_FOLLOW_UPS = 3;
/** Rich parts of one answer (project brief, team, links…); a cap keeps a turn readable. */
export const MAX_ANSWER_BLOCKS = 12;
export const MAX_FEEDBACK_NOTE_LENGTH = 1000;

/**
 * Why an answer got a thumbs down, picked as a chip before the optional note,
 * so the review queue can group gaps by cause (AI-native research §4.11).
 */
export const FEEDBACK_REASON = tagList({
  wrong_project: "Wrong project",
  missing_project: "Missing a project",
  out_of_date: "Out-of-date details",
  wrong_verdict: "Wrong verdict",
  other: "Other",
});

/**
 * Tag lists admins can add values to in Settings. Built-in values here never
 * change; added ones live in the tag_values table. Status and roles stay
 * fixed because code depends on each value.
 */
export const EXTENDABLE_TAG_LISTS = {
  industry: INDUSTRY,
  product_types: PRODUCT_TYPE,
  services: SERVICE,
  ai_features: AI_FEATURE,
  flows: FLOW,
  business_model: BUSINESS_MODEL,
} as const;

export type TagListName = keyof typeof EXTENDABLE_TAG_LISTS;

export const TAG_LIST_NAMES = Object.keys(EXTENDABLE_TAG_LISTS) as TagListName[];

export const TAG_LIST_TITLES: Record<TagListName, string> = {
  industry: "Industry",
  product_types: "Product type",
  services: "Services",
  ai_features: "AI features",
  flows: "Flows",
  business_model: "Business model",
};

/** localStorage key for the light/dark choice; unset means follow the system setting. */
export const THEME_STORAGE_KEY = "theme";
