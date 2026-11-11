import type { Badge, Brand, NavSpec, Tone } from "../types";
import { icon } from "./icons";
import { mark } from "./marks";

export const WIDTH = 1440;
export const HEIGHT = 900;

export function esc(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const TONES: Record<Tone, string> = {
  good: "var(--good)",
  warn: "var(--warn)",
  bad: "var(--bad)",
  info: "var(--info)",
  neutral: "var(--muted)",
  brand: "var(--primary)",
};

const LIGHT_TONES = "--good:#15803D;--warn:#B45309;--bad:#C2410C;--info:#1D4ED8";
const DARK_TONES = "--good:#4ADE80;--warn:#FBBF24;--bad:#FB7185;--info:#7DD3FC";

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}
body{font-family:var(--font);color:var(--ink);background:var(--canvas);font-size:14px;line-height:1.45;-webkit-font-smoothing:antialiased;font-feature-settings:"tnum" 1}
.display{font-family:var(--display)}
.muted{color:var(--muted)}
.row{display:flex;align-items:center;gap:10px}
.grow{flex:1;min-width:0}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:20px}
.card-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.card-title{font-weight:650;font-size:15px}
.link{color:var(--emph);font-weight:600;font-size:13px}
.btn{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:calc(var(--r) - 4px);font-weight:600;font-size:13px;border:1px solid var(--line);background:var(--surface);color:var(--ink);white-space:nowrap}
.btn.primary{background:var(--primary);color:var(--on-primary);border-color:transparent}
.btn.sm{height:28px;padding:0 10px;font-size:12px}
.pill{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 9px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;color:var(--tone);background:color-mix(in srgb,var(--tone) 13%,transparent)}
.pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.avatar{border-radius:50%;display:inline-grid;place-items:center;font-weight:700;color:#fff;flex:none;letter-spacing:.02em}
.ic{flex:none}
.sep{height:1px;background:var(--line)}
`;

/** A whole HTML document: the brand's colours and fonts as variables, then the template's own CSS. */
export function documentHtml(brand: Brand, css: string, body: string): string {
  const vars = `:root{--primary:${brand.primary};--on-primary:${brand.onPrimary};--accent:${brand.accent};--ink:${brand.ink};--muted:${brand.muted};--canvas:${brand.canvas};--surface:${brand.surface};--line:${brand.line};--font:${brand.font};--display:${brand.display};--r:${brand.radius}px;--side-bg:${brand.sidebar.bg};--side-ink:${brand.sidebar.ink};--side-active:${brand.sidebar.activeBg};--side-active-ink:${brand.sidebar.activeInk};${brand.dark ? DARK_TONES : LIGHT_TONES};--emph:color-mix(in srgb,var(--primary) 72%,var(--ink))}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(brand.name)}</title><style>${vars}${BASE_CSS}${css}</style></head><body>${body}</body></html>`;
}

const AVATAR_COLOURS = ["#E07A5F", "#3D7EA6", "#8E6CC8", "#2A9D8F", "#D1495B", "#E9A23B", "#5C7AEA", "#4C956C", "#B5651D", "#C05299"];

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function avatar(name: string, size = 32): string {
  const hash = [...name].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
  const colour = AVATAR_COLOURS[hash % AVATAR_COLOURS.length] ?? "#888";
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${colour};font-size:${Math.round(size * 0.38)}px">${esc(initials(name))}</span>`;
}

export function badge(value: Badge): string {
  return `<span class="pill" style="--tone:${TONES[value.tone]}">${esc(value.label)}</span>`;
}

export function toneColour(tone: Tone): string {
  return TONES[tone];
}

/** SVG attributes can't read CSS variables, so charts take the colour itself. */
export function badColour(brand: Brand): string {
  return brand.dark ? "#FB7185" : "#C2410C";
}

export function button(label: string, primary = false, extra = ""): string {
  const lead = primary && /^(New|Add|Assign|Create|Invite)/.test(label) ? icon("plus", 16) : "";
  return `<span class="btn ${primary ? "primary" : ""} ${extra}">${lead}${esc(label)}</span>`;
}

export function actions(labels: string[] | undefined): string {
  if (!labels?.length) return "";
  return `<div class="row">${labels.map((label, index) => button(label, index === labels.length - 1)).join("")}</div>`;
}

/** `tile` sets the mark on a white square, so it still reads on a backdrop in its own colour. */
export function wordmark(brand: Brand, size = 30, colour = "var(--ink)", tile = false): string {
  const suffix = brand.suffix ? `<span style="font-weight:400;opacity:.7"> ${esc(brand.suffix)}</span>` : "";
  const logo = mark(brand.mark, brand.primary, brand.accent, size);
  const framed = tile ? `<span style="display:grid;place-items:center;padding:5px;border-radius:12px;background:#fff">${logo}</span>` : logo;
  return `<span class="row" style="gap:10px">${framed}<span class="display" style="font-weight:700;font-size:${Math.round(size * 0.62)}px;letter-spacing:-.01em;color:${colour}">${esc(brand.name)}${suffix}</span></span>`;
}

const SHELL_CSS = `
.app{display:flex;height:${HEIGHT}px}
.side{width:248px;flex:none;background:var(--side-bg);color:var(--side-ink);display:flex;flex-direction:column;padding:20px 14px;border-right:1px solid var(--line)}
.side .brand{padding:2px 8px 18px}
.ws{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:calc(var(--r) - 2px);border:1px solid color-mix(in srgb,var(--side-ink) 14%,transparent);margin-bottom:18px;font-size:13px;font-weight:600}
.nav-item{display:flex;align-items:center;gap:11px;height:38px;padding:0 10px;border-radius:calc(var(--r) - 4px);font-size:14px;font-weight:500;opacity:.82;margin-bottom:2px}
.nav-item.on{background:var(--side-active);color:var(--side-active-ink);opacity:1;font-weight:600}
.nav-count{margin-left:auto;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--side-ink) 12%,transparent)}
.nav-item.on .nav-count{background:var(--primary);color:var(--on-primary)}
.side-foot{margin-top:auto;display:flex;align-items:center;gap:10px;padding:12px 8px 0;border-top:1px solid color-mix(in srgb,var(--side-ink) 12%,transparent);font-size:13px}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.top{height:64px;flex:none;display:flex;align-items:center;gap:14px;padding:0 32px;border-bottom:1px solid var(--line);background:var(--surface)}
.search{display:flex;align-items:center;gap:9px;width:380px;height:38px;padding:0 12px;border-radius:calc(var(--r) - 4px);background:var(--canvas);border:1px solid var(--line);color:var(--muted);font-size:13px}
.kbd{margin-left:auto;font-size:11px;border:1px solid var(--line);border-radius:5px;padding:0 5px;background:var(--surface)}
.icon-btn{width:38px;height:38px;display:grid;place-items:center;border-radius:calc(var(--r) - 4px);border:1px solid var(--line);color:var(--muted);position:relative;background:var(--surface)}
.dot{position:absolute;top:8px;right:9px;width:7px;height:7px;border-radius:50%;background:var(--accent);border:1.5px solid var(--surface)}
.content{flex:1;min-height:0;overflow:hidden;padding:26px 32px}
.page-head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:22px;gap:20px}
.page-title{font-family:var(--display);font-size:26px;font-weight:700;letter-spacing:-.015em;line-height:1.2}
.page-sub{color:var(--muted);margin-top:4px}
`;

export function shellCss(): string {
  return SHELL_CSS;
}

/** The signed-in app frame: sidebar with the brand and navigation, top bar with search. */
export function appShell(brand: Brand, nav: NavSpec, content: string, flush = false): string {
  const items = nav.items
    .map((item) => {
      const count = item.count === undefined ? "" : `<span class="nav-count">${item.count}</span>`;
      return `<div class="nav-item ${item.label === nav.active ? "on" : ""}">${icon(item.icon, 19)}<span>${esc(item.label)}</span>${count}</div>`;
    })
    .join("");
  const workspace = nav.workspace
    ? `<div class="ws">${avatar(nav.workspace, 24)}<span class="grow">${esc(nav.workspace)}</span>${icon("chevronDown", 16)}</div>`
    : "";
  return `<div class="app">
    <aside class="side"><div class="brand">${wordmark(brand, 30, "var(--side-ink)")}</div>${workspace}<nav>${items}</nav>
      <div class="side-foot">${avatar(nav.user.name, 34)}<div class="grow"><div style="font-weight:600">${esc(nav.user.name)}</div><div style="opacity:.65;font-size:12px">${esc(nav.user.role)}</div></div>${icon("more", 18)}</div>
    </aside>
    <div class="main">
      <header class="top"><div class="search">${icon("search", 17)}<span>${esc(nav.search)}</span><span class="kbd">⌘K</span></div><div class="grow"></div>
        <span class="icon-btn">${icon("bell", 18)}<span class="dot"></span></span>${avatar(nav.user.name, 36)}</header>
      <div class="content" ${flush ? 'style="padding:0"' : ""}>${content}</div>
    </div>
  </div>`;
}

export function pageHead(title: string, subtitle: string | undefined, right: string): string {
  const sub = subtitle ? `<div class="page-sub">${esc(subtitle)}</div>` : "";
  return `<div class="page-head"><div><h1 class="page-title">${esc(title)}</h1>${sub}</div>${right}</div>`;
}
