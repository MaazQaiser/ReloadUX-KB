import type { Brand, InboxSpec, ListSpec } from "../types";
import { GAP } from "./dashboard";
import { icon } from "./icons";
import { PANEL_CSS, panel, table } from "./panels";
import { actions, appShell, avatar, badge, esc, pageHead, shellCss } from "./shell";

const LIST_CSS = `
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:16px}
.tab{padding:10px 14px;font-weight:600;color:var(--muted);font-size:13.5px;border-bottom:2px solid transparent;margin-bottom:-1px;display:flex;gap:7px;align-items:center}
.tab.on{color:var(--ink);border-color:var(--primary)}
.tab-count{font-size:11px;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--muted) 14%,transparent)}
.tab.on .tab-count{background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)}
.toolbar{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid var(--line);border-radius:999px;font-size:13px;font-weight:500;background:var(--surface);white-space:nowrap}
.chip.on{border-color:var(--primary);color:var(--primary);background:color-mix(in srgb,var(--primary) 7%,var(--surface))}
.bulk{display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:calc(var(--r) - 2px);background:var(--ink);color:var(--surface);font-size:13px;font-weight:600;margin-bottom:12px}
.bulk .btn{background:transparent;color:inherit;border-color:color-mix(in srgb,var(--surface) 30%,transparent)}
.foot{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;font-size:12.5px;color:var(--muted)}
`;

function tabs(spec: ListSpec["tabs"]): string {
  if (!spec) return "";
  const items = spec.items.map(
    (tab) => `<span class="tab ${tab.label === spec.active ? "on" : ""}">${esc(tab.label)}${tab.count === undefined ? "" : `<span class="tab-count">${tab.count}</span>`}</span>`,
  );
  return `<div class="tabs">${items.join("")}</div>`;
}

/** A table of records with tabs, filter chips and optional bulk actions. */
export function list(spec: ListSpec, brand: Brand) {
  const filters = spec.filters
    ? `<div class="toolbar"><span class="chip">${icon("filter", 15)}Filters</span>${spec.filters.map((filter) => `<span class="chip">${esc(filter)}${icon("chevronDown", 14)}</span>`).join("")}<span class="grow"></span><span class="chip">${icon("download", 15)}Export</span></div>`
    : "";
  const bulk = spec.bulk
    ? `<div class="bulk"><span class="grow">${esc(spec.bulk.label)}</span>${spec.bulk.actions.map((label) => `<span class="btn sm">${esc(label)}</span>`).join("")}</div>`
    : "";
  const foot = spec.footer
    ? `<div class="foot"><span>${esc(spec.footer)}</span><span class="row" style="gap:6px"><span class="btn sm">${icon("chevronLeft", 14)}</span><span class="btn sm">${icon("chevronRight", 14)}</span></span></div>`
    : "";
  const grid = `<div class="card" style="padding:0;overflow:hidden">${table(spec.table, Boolean(spec.bulk))}${foot}</div>`;
  const body = spec.aside?.length
    ? `<div style="display:grid;grid-template-columns:1fr 330px;gap:${GAP}px;align-items:start">${grid}<div style="display:flex;flex-direction:column;gap:${GAP}px">${spec.aside.map((item) => panel(item, brand, 290, 170)).join("")}</div></div>`
    : grid;
  const content = `${pageHead(spec.title, spec.subtitle, actions(spec.actions))}${tabs(spec.tabs)}${filters}${bulk}${body}`;
  return { css: shellCss() + PANEL_CSS + LIST_CSS, body: appShell(brand, spec.nav, content) };
}

const INBOX_CSS = `
.inbox{display:grid;height:100%;grid-template-columns:360px 1fr auto}
.threads{border-right:1px solid var(--line);background:var(--surface);display:flex;flex-direction:column}
.threads-head{padding:20px 20px 12px}
.thread{display:flex;gap:12px;padding:14px 20px;border-bottom:1px solid var(--line)}
.thread.on{background:color-mix(in srgb,var(--primary) 7%,var(--surface));box-shadow:inset 3px 0 0 var(--primary)}
.thread-name{font-weight:600;font-size:13.5px}
.thread.unread .thread-name::after{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--primary);margin-left:7px;vertical-align:2px}
.thread-preview{color:var(--muted);font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.convo{display:flex;flex-direction:column;min-width:0;background:var(--canvas)}
.convo-head{display:flex;align-items:center;gap:12px;padding:16px 28px;border-bottom:1px solid var(--line);background:var(--surface)}
.msgs{flex:1;padding:24px 28px;display:flex;flex-direction:column;gap:16px;overflow:hidden}
.msg{display:flex;gap:10px;max-width:72%}
.msg.us{align-self:flex-end;flex-direction:row-reverse}
.bubble{padding:11px 14px;border-radius:16px;background:var(--surface);border:1px solid var(--line);font-size:13.5px}
.msg.us .bubble{background:var(--primary);color:var(--on-primary);border-color:transparent}
.msg-meta{font-size:11.5px;color:var(--muted);margin-top:4px}
.msg.us .msg-meta{text-align:right}
.reply{margin:0 28px 22px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);padding:12px 14px}
.inbox-aside{width:320px;border-left:1px solid var(--line);padding:20px;display:flex;flex-direction:column;gap:16px;background:var(--surface)}
.inbox-aside .card{border:0;padding:0}
`;

/** Conversations: a thread list, the open conversation and a context panel. */
export function inbox(spec: InboxSpec, brand: Brand) {
  const threads = spec.threads
    .map(
      (thread, index) => `<div class="thread ${index === spec.active ? "on" : ""} ${thread.unread ? "unread" : ""}">${avatar(thread.name, 38)}<div class="grow">
        <div class="row" style="justify-content:space-between"><span class="thread-name">${esc(thread.name)}</span><span class="cell-sub">${esc(thread.time)}</span></div>
        <div class="thread-preview">${esc(thread.preview)}</div>${thread.badge ? `<div style="margin-top:6px">${badge(thread.badge)}</div>` : ""}</div></div>`,
    )
    .join("");
  const { thread } = spec;
  const messages = thread.messages
    .map(
      (message) => `<div class="msg ${message.from}">${avatar(message.author, 30)}<div><div class="bubble">${esc(message.text)}</div><div class="msg-meta">${esc(message.author)} · ${esc(message.time)}</div></div></div>`,
    )
    .join("");
  const suggestions = thread.suggestions?.length
    ? `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">${icon("sparkle", 15, 'style="color:var(--primary)"')}${thread.suggestions.map((text) => `<span class="chip" style="height:28px;font-size:12.5px">${esc(text)}</span>`).join("")}</div>`
    : "";
  const aside = spec.aside?.length ? `<aside class="inbox-aside">${spec.aside.map((item) => panel(item, brand, 280, 160)).join('<div class="sep"></div>')}</aside>` : "";
  const filters = spec.filters.map((filter, index) => `<span class="chip ${index === 0 ? "on" : ""}" style="height:28px;font-size:12.5px">${esc(filter)}</span>`).join("");
  const content = `<div class="inbox">
    <section class="threads"><div class="threads-head"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h1 class="page-title" style="font-size:22px">${esc(spec.title)}</h1><span class="icon-btn" style="width:34px;height:34px">${icon("pen", 16)}</span></div><div class="row" style="gap:6px">${filters}</div></div>${threads}</section>
    <section class="convo"><div class="convo-head">${avatar(thread.name, 40)}<div class="grow"><div style="font-weight:650;font-size:15px">${esc(thread.name)}</div><div class="cell-sub">${esc(thread.sub)}</div></div>${thread.badge ? badge(thread.badge) : ""}<span class="icon-btn">${icon("video", 17)}</span><span class="icon-btn">${icon("more", 17)}</span></div>
      <div class="msgs">${messages}</div>
      <div class="reply">${suggestions}<div class="row"><span class="muted grow">${esc(thread.reply)}</span>${icon("paperclip", 18, 'style="color:var(--muted)"')}<span class="btn primary sm" style="height:32px">${icon("send", 15)}Send</span></div></div>
    </section>${aside}</div>`;
  return { css: shellCss() + PANEL_CSS + LIST_CSS + INBOX_CSS, body: appShell(brand, spec.nav, content, true) };
}
