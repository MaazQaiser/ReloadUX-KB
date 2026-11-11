import type { ArtKind } from "./templates/art";
import type { IconName } from "./templates/icons";
import type { Tone } from "./types";

/** Specs for the phone screens and the public site, which shows a phone in its hero. */
export type MobileBlock =
  | { kind: "header"; title: string; sub?: string; back?: boolean; action?: IconName }
  | { kind: "greeting"; hello: string; name: string }
  | { kind: "hero"; label: string; value: string; sub: string; spark?: number[]; chips?: string[] }
  | { kind: "chips"; items: string[]; active: number }
  | { kind: "section"; title: string; action?: string }
  | { kind: "rows"; items: { icon?: IconName; avatar?: string; art?: ArtKind; tint?: string; title: string; sub: string; right?: string; rightSub?: string; tone?: Tone }[] }
  | { kind: "bubbles"; messages: { from: "bot" | "user"; text: string }[] }
  | { kind: "goals"; items: { label: string; value: number; meta: string; color?: string }[] }
  | { kind: "days"; items: { day: string; date: string }[]; active: number }
  | { kind: "slots"; items: string[]; active: number }
  | { kind: "profile"; name: string; role: string; meta: string; tags: string[] }
  | { kind: "product"; art: ArtKind; tint: string; name: string; price: string; note: string; swatches?: string[] }
  | { kind: "tiles"; items: { art: ArtKind; tint: string; name: string; price: string }[] }
  | { kind: "options"; items: { icon: IconName; title: string; sub: string; selected?: boolean }[] }
  | { kind: "progress"; step: number; total: number }
  | { kind: "title"; eyebrow?: string; title: string; body?: string }
  | { kind: "bars"; labels: string[]; values: number[]; active: number }
  | { kind: "summary"; lines: { label: string; value: string }[]; total: { label: string; value: string } }
  | { kind: "toggles"; items: { title: string; sub: string; on: boolean }[] }
  | { kind: "input"; placeholder: string; icon?: IconName }
  | { kind: "cta"; label: string; secondary?: string; icon?: IconName }
  | { kind: "confirm"; title: string; body: string; lines: { label: string; value: string }[] };

export interface Phone {
  label: string;
  blocks: MobileBlock[];
  tabbar?: { items: IconName[]; active: number };
  dark?: boolean;
  /** Pins the last blocks to the bottom of the screen, above the tab bar. */
  footer?: MobileBlock[];
}

export interface MobileSpec {
  template: "mobile";
  backdrop: string;
  headline: { eyebrow: string; title: string; ink: string };
  phones: [Phone, Phone, Phone];
}

export interface Product {
  name: string;
  price: string;
  art: ArtKind;
  tint: string;
  tag?: string;
  note?: string;
}

export interface MarketingSpec {
  template: "marketing";
  announcement?: string;
  links: string[];
  cta: string;
  hero: {
    eyebrow?: string;
    title: string;
    body: string;
    primary: string;
    secondary?: string;
    proof?: string;
    visual: { kind: "products"; items: Product[] } | { kind: "phone"; phone: Phone; cards: { icon: IconName; title: string; sub: string }[] };
  };
  section: { title: string; sub?: string; action?: string } & (
    | { kind: "products"; products: Product[] }
    | { kind: "features"; features: { icon: IconName; title: string; body: string }[] }
  );
  logos?: { label: string; names: string[] };
}
