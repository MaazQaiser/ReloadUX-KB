import type { Flow } from "@/schemas/tags";
import type { ArtKind } from "./templates/art";
import type { IconName } from "./templates/icons";
import type { MarkKind } from "./templates/marks";
import type { MarketingSpec, MobileSpec } from "./types-mobile";

export type { MarketingSpec, MobileBlock, MobileSpec, Phone, Product } from "./types-mobile";

/** A fictional client product's own look: these screens are theirs, not reloadux's. */
export interface Brand {
  name: string;
  /** Lighter second word of the wordmark, like "Care" in "Calmly Care". */
  suffix?: string;
  mark: MarkKind;
  primary: string;
  onPrimary: string;
  accent: string;
  ink: string;
  muted: string;
  canvas: string;
  surface: string;
  line: string;
  sidebar: { bg: string; ink: string; activeBg: string; activeInk: string };
  font: string;
  display: string;
  radius: number;
  /** Dark interfaces get lighter status colours so they stay readable. */
  dark?: boolean;
}

export type Tone = "good" | "warn" | "bad" | "info" | "neutral" | "brand";
export interface Badge {
  label: string;
  tone: Tone;
}

export interface NavSpec {
  items: { icon: IconName; label: string; count?: number }[];
  active: string;
  workspace?: string;
  user: { name: string; role: string };
  search: string;
}

export type Cell =
  | string
  | { text: string; sub?: string; avatar?: string; icon?: IconName; strong?: boolean }
  | { badge: Badge }
  | { progress: number; label: string }
  | { actions: string[] };

export interface Table {
  title?: string;
  columns: string[];
  rows: Cell[][];
  /** Columns aligned right, by index (numbers and money). */
  numeric?: number[];
  selected?: number[];
}

export interface Series {
  name: string;
  values: number[];
  /** "primary", "accent" or a CSS colour. */
  color?: string;
}

export interface ChartSpec {
  title: string;
  subtitle?: string;
  kind: "area" | "bar" | "stacked";
  labels: string[];
  series: Series[];
  total?: string;
  ranges?: string[];
}

export interface Kpi {
  label: string;
  value: string;
  delta?: string;
  tone?: Tone;
  spark?: number[];
  icon?: IconName;
}

export interface ListItem {
  title: string;
  sub?: string;
  avatar?: string;
  icon?: IconName;
  badge?: Badge;
  right?: string;
  actions?: string[];
}

/** Cards shared by the dashboard, detail and chat templates. */
export type Panel =
  | { kind: "list"; title: string; action?: string; items: ListItem[] }
  | { kind: "donut"; title: string; center: string; centerSub: string; segments: { label: string; value: number; color: string }[] }
  | { kind: "bars"; title: string; action?: string; items: { label: string; value: number; display: string; color?: string }[] }
  | { kind: "table"; table: Table }
  | { kind: "chart"; chart: ChartSpec }
  | { kind: "callout"; title: string; body: string; action: string; icon: IconName }
  | { kind: "fields"; title: string; fields: { label: string; value: string }[]; columns?: 2 | 3 }
  | { kind: "steps"; title: string; steps: { label: string; meta: string; state: "done" | "current" | "todo" }[] }
  | {
      kind: "form";
      title: string;
      sub?: string;
      fields: { label: string; value: string; type?: "text" | "select" | "toggle" | "choice"; hint?: string; half?: boolean; on?: boolean }[];
    }
  | { kind: "files"; title: string; files: { name: string; meta: string; badge?: Badge }[] }
  | { kind: "note"; title: string; body: string; author?: string }
  | {
      kind: "order";
      title: string;
      items: { name: string; meta: string; price: string; art: ArtKind; tint: string }[];
      lines: { label: string; value: string }[];
      total: { label: string; value: string };
      action: string;
    };

export interface DashboardSpec {
  template: "dashboard";
  nav: NavSpec;
  title: string;
  subtitle?: string;
  actions?: string[];
  kpis: Kpi[];
  main: Panel;
  side: Panel;
  bottom?: Panel[];
}

export interface ListSpec {
  template: "list";
  nav: NavSpec;
  title: string;
  subtitle?: string;
  actions?: string[];
  tabs?: { items: { label: string; count?: number }[]; active: string };
  filters?: string[];
  table: Table;
  footer?: string;
  bulk?: { label: string; actions: string[] };
  aside?: Panel[];
}

export interface Thread {
  name: string;
  preview: string;
  time: string;
  unread?: boolean;
  badge?: Badge;
}

export interface InboxSpec {
  template: "inbox";
  nav: NavSpec;
  title: string;
  filters: string[];
  threads: Thread[];
  active: number;
  thread: {
    name: string;
    sub: string;
    badge?: Badge;
    messages: { from: "them" | "us"; author: string; text: string; time: string }[];
    reply: string;
    suggestions?: string[];
  };
  aside?: Panel[];
}

export type DetailChrome =
  | { kind: "app"; nav: NavSpec }
  | { kind: "site"; links: string[]; steps?: string[]; activeStep?: number };

export interface DetailSpec {
  template: "detail";
  chrome: DetailChrome;
  breadcrumb?: string[];
  title: string;
  subtitle?: string;
  badge?: Badge;
  avatar?: string;
  actions?: string[];
  tabs?: { items: string[]; active: string };
  main: Panel[];
  aside: Panel[];
}

export interface SocialPost {
  channel: string;
  handle: string;
  text: string;
  poster: { headline: string; background: string; ink: string };
  ratio: string;
  badge: Badge;
}

export type ChatMessage =
  | { from: "bot"; text: string; options?: { title: string; sub: string; selected?: boolean }[] }
  | { from: "user"; text: string }
  | { from: "steps"; title: string; items: { label: string; state: "done" | "running" | "todo" }[] };

export interface ChatbotSpec {
  template: "chatbot";
  nav?: NavSpec;
  header: { title: string; sub: string; badge?: Badge };
  messages: ChatMessage[];
  chips?: string[];
  composer: string;
  disclaimer?: string;
  panel:
    | { kind: "summary"; title: string; sub?: string; panels: Panel[]; action?: string }
    | { kind: "canvas"; title: string; tabs: string[]; posts: SocialPost[]; schedule: { label: string; value: string }[] };
}

export interface GameSpec {
  template: "game";
  chapter: { number: number; name: string; blurb: string };
  player: { name: string; level: number; xp: number };
  currencies: { icon: IconName; value: string }[];
  quests: { name: string; state: "done" | "current" | "locked"; stars?: number }[];
  party: string[];
}

export interface BoardSpec {
  template: "board";
  kind: string;
  version: string;
  dark?: boolean;
  colors: { name: string; hex: string; ink: string }[];
  type: { family: string; display: string; scale: { label: string; size: number; weight: number; text: string }[] };
  showcase:
    | {
        kind: "components";
        buttons: [string, string, string];
        badges: Badge[];
        fields: { label: string; value: string; select?: boolean }[];
        row: { columns: string[]; cells: [string, string, string]; sub: string; badge: Badge };
        tabs: string[];
        toggle: string;
      }
    | { kind: "identity"; icons: IconName[] };
}

export type ScreenSpec = DashboardSpec | ListSpec | InboxSpec | DetailSpec | ChatbotSpec | MobileSpec | MarketingSpec | GameSpec | BoardSpec;

export interface Screen {
  /** Plain English; it doubles as the image's alt text. */
  caption: string;
  flow?: Flow;
  spec: ScreenSpec;
}

export interface ProjectScreens {
  slug: string;
  brand: Brand;
  /** The first screen becomes the project's cover. */
  screens: Screen[];
}
