import type { Brand, ChatbotSpec, ChatMessage, SocialPost } from "../types";
import { icon } from "./icons";
import { mark } from "./marks";
import { PANEL_CSS, panel } from "./panels";
import { appShell, avatar, badge, button, esc, shellCss, wordmark } from "./shell";

const CHAT_CSS = `
.chat-wrap{display:flex;height:100%}
.chat{flex:1;min-width:0;display:flex;flex-direction:column;background:var(--canvas)}
.chat-head{display:flex;align-items:center;gap:12px;padding:16px 28px;border-bottom:1px solid var(--line);background:var(--surface)}
.chat-body{flex:1;padding:26px 28px 10px;display:flex;flex-direction:column;gap:18px;overflow:hidden}
.c-msg{display:flex;gap:12px;max-width:86%}
.c-msg.user{align-self:flex-end}
.c-msg > svg,.c-msg > .avatar{flex:none}
.c-bubble{padding:12px 15px;border-radius:18px;border-top-left-radius:6px;background:var(--surface);border:1px solid var(--line);font-size:14px}
.c-msg.user .c-bubble{background:var(--primary);color:var(--on-primary);border-color:transparent;border-radius:18px;border-bottom-right-radius:6px}
.opts{display:grid;gap:8px;margin-top:10px}
.opt{display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--surface)}
.opt.on{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 6%,var(--surface))}
.radio{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--line);flex:none}
.opt.on .radio{border:5px solid var(--primary)}
.agent{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:12px 14px;min-width:340px}
.agent-row{display:flex;align-items:center;gap:10px;font-size:13px;padding:5px 0}
.spin{width:16px;height:16px;border-radius:50%;border:2px solid color-mix(in srgb,var(--primary) 25%,transparent);border-top-color:var(--primary)}
.quick{display:flex;gap:8px;padding:0 28px 12px;flex-wrap:wrap}
.quick span{height:32px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid color-mix(in srgb,var(--primary) 40%,transparent);color:var(--primary);font-weight:600;font-size:13px;background:var(--surface)}
.composer{margin:0 28px 10px;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 6px 20px rgba(15,23,42,.06)}
.send{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--primary);color:var(--on-primary)}
.disclaimer{text-align:center;font-size:11.5px;color:var(--muted);padding-bottom:14px}
.c-panel{border-left:1px solid var(--line);background:var(--surface);padding:22px;display:flex;flex-direction:column;gap:16px;overflow:hidden}
.c-panel .card{padding:16px}
.posts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.post{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--canvas)}
.post-head{display:flex;align-items:center;gap:8px;padding:10px 12px;font-size:12.5px}
.poster{display:grid;place-items:center;text-align:center;padding:16px;font-family:var(--display);font-weight:800;letter-spacing:-.02em;line-height:1.05}
.post-text{padding:10px 12px;font-size:12.5px;line-height:1.45;height:92px;overflow:hidden}
.post-foot{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-top:1px solid var(--line);font-size:12px}
.sched{display:flex;align-items:center;gap:14px;margin-top:auto;padding:14px 16px;border-radius:14px;background:var(--canvas);border:1px solid var(--line)}
`;

function message(item: ChatMessage, brand: Brand, user: string): string {
  if (item.from === "user") return `<div class="c-msg user"><div class="c-bubble">${esc(item.text)}</div>${avatar(user, 32)}</div>`;
  const bot = mark(brand.mark, brand.primary, brand.accent, 32);
  if (item.from === "steps") {
    const rows = item.items
      .map((step) => {
        const lead = step.state === "done" ? `<span style="color:#15803D">${icon("check", 16)}</span>` : step.state === "running" ? `<span class="spin"></span>` : `<span class="radio" style="width:16px;height:16px"></span>`;
        return `<div class="agent-row" style="${step.state === "todo" ? "color:var(--muted)" : ""}">${lead}${esc(step.label)}</div>`;
      })
      .join("");
    return `<div class="c-msg">${bot}<div class="agent"><div class="row" style="font-weight:650;font-size:13px;margin-bottom:4px">${icon("sparkle", 15, 'style="color:var(--primary)"')}${esc(item.title)}</div>${rows}</div></div>`;
  }
  const options = item.options?.length
    ? `<div class="opts">${item.options.map((option) => `<div class="opt ${option.selected ? "on" : ""}"><span class="radio"></span><div><div style="font-weight:600;font-size:13.5px">${esc(option.title)}</div><div class="cell-sub">${esc(option.sub)}</div></div></div>`).join("")}</div>`
    : "";
  return `<div class="c-msg">${bot}<div><div class="c-bubble">${esc(item.text)}</div>${options}</div></div>`;
}

function post(item: SocialPost): string {
  const [w, h] = item.ratio.split(":").map(Number);
  const height = Math.round((216 * (h ?? 1)) / (w ?? 1));
  return `<div class="post"><div class="post-head">${avatar(item.channel, 22)}<b>${esc(item.channel)}</b><span class="muted">${esc(item.handle)}</span></div>
    <div class="poster" style="height:${Math.min(height, 250)}px;background:${item.poster.background};color:${item.poster.ink};font-size:${height > 200 ? 26 : 22}px">${esc(item.poster.headline)}</div>
    <div class="post-text">${esc(item.text)}</div><div class="post-foot">${badge(item.badge)}<span class="muted">${esc(item.ratio)}</span></div></div>`;
}

/** A conversation beside a context panel: an intake summary, or a canvas of drafts the agent made. */
export function chatbot(spec: ChatbotSpec, brand: Brand) {
  const user = spec.nav?.user.name ?? "You";
  const chips = spec.chips?.length ? `<div class="quick">${spec.chips.map((chip) => `<span>${esc(chip)}</span>`).join("")}</div>` : "";
  const chat = `<section class="chat">
    <div class="chat-head">${mark(brand.mark, brand.primary, brand.accent, 40)}<div class="grow"><div style="font-weight:650;font-size:15px">${esc(spec.header.title)}</div><div class="cell-sub">${esc(spec.header.sub)}</div></div>${spec.header.badge ? badge(spec.header.badge) : ""}</div>
    <div class="chat-body">${spec.messages.map((item) => message(item, brand, user)).join("")}</div>${chips}
    <div class="composer"><span class="muted grow">${esc(spec.composer)}</span><span style="color:var(--muted)">${icon("mic", 19)}</span><span class="send">${icon("arrowUp", 18)}</span></div>
    ${spec.disclaimer ? `<div class="disclaimer">${esc(spec.disclaimer)}</div>` : '<div style="height:12px"></div>'}</section>`;

  const { panel: side } = spec;
  const panelHtml =
    side.kind === "summary"
      ? `<aside class="c-panel" style="width:380px"><div><div style="font-weight:700;font-size:16px">${esc(side.title)}</div>${side.sub ? `<div class="cell-sub">${esc(side.sub)}</div>` : ""}</div>${side.panels.map((item) => panel(item, brand, 300, 150)).join("")}${side.action ? `<div style="margin-top:auto">${button(side.action, true)}</div>` : ""}</aside>`
      : `<aside class="c-panel" style="width:760px;background:var(--canvas)"><div class="row"><div class="grow" style="font-weight:700;font-size:17px">${esc(side.title)}</div>${button("Regenerate")}${button("Approve all", true)}</div>
          <div class="row" style="gap:6px">${side.tabs.map((tab, i) => `<span class="chip ${i === 0 ? "on" : ""}" style="height:30px;display:inline-flex;align-items:center;padding:0 12px;border-radius:999px;border:1px solid ${i === 0 ? "var(--primary)" : "var(--line)"};font-size:12.5px;font-weight:600;${i === 0 ? "color:var(--primary)" : ""}">${esc(tab)}</span>`).join("")}</div>
          <div class="posts">${side.posts.map(post).join("")}</div>
          <div class="sched">${icon("calendar", 20, 'style="color:var(--primary)"')}${side.schedule.map((item) => `<div><div class="cell-sub">${esc(item.label)}</div><div style="font-weight:650;font-size:13.5px">${esc(item.value)}</div></div>`).join('<span style="width:1px;height:30px;background:var(--line)"></span>')}<span class="grow"></span>${button("Schedule 3 posts", true)}</div></aside>`;

  const body = `<div class="chat-wrap">${chat}${panelHtml}</div>`;
  const css = shellCss() + PANEL_CSS + CHAT_CSS;
  if (spec.nav) return { css, body: appShell(brand, spec.nav, body, true) };
  return { css, body: `<header class="top">${wordmark(brand)}</header><div style="height:836px">${body}</div>` };
}
