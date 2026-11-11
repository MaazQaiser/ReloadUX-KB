import type { Brand, MobileSpec, Phone } from "../types";
import { icon } from "./icons";
import { block, BLOCK_CSS } from "./mobile-blocks";
import { esc, wordmark } from "./shell";

export const PHONE_CSS = `
.phone{width:320px;height:660px;border-radius:54px;background:#0B0B0F;padding:10px;box-shadow:0 40px 80px -30px rgba(10,10,30,.45),0 0 0 1.5px rgba(255,255,255,.08) inset;flex:none}
.screen{position:relative;width:100%;height:100%;border-radius:44px;overflow:hidden;background:var(--p-bg);color:var(--p-ink);
  --p-bg:var(--canvas);--p-card:var(--surface);--p-ink:var(--ink);--p-muted:var(--muted);--p-line:var(--line);--ink-strong:var(--ink)}
.phone.dark .screen{--p-bg:color-mix(in srgb,var(--ink) 88%,#000);--p-card:rgba(255,255,255,.07);--p-ink:#fff;--p-muted:rgba(255,255,255,.62);--p-line:rgba(255,255,255,.1);--ink-strong:#fff}
.island{position:absolute;top:10px;left:50%;transform:translateX(-50%);width:98px;height:29px;border-radius:20px;background:#000;z-index:3}
.status{height:50px;display:flex;align-items:center;justify-content:space-between;padding:6px 26px 0 30px;font-weight:650;font-size:14px}
.screen-body{padding:4px 16px 0}
.screen-foot{position:absolute;left:0;right:0;bottom:0;padding:18px 16px 0;background:linear-gradient(to bottom,transparent,var(--p-bg) 18px)}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:80px;display:flex;justify-content:space-around;padding:12px 18px 0;background:var(--p-card);border-top:1px solid var(--p-line);backdrop-filter:blur(10px);color:var(--p-muted)}
.tabbar .on{color:var(--primary)}
.home-ind{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:118px;height:5px;border-radius:9px;background:var(--p-ink);opacity:.85;z-index:3}
${BLOCK_CSS}
`;

function statusIcons(): string {
  return `<span class="row" style="gap:6px"><svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor"/><rect x="4.5" y="5" width="3" height="6" rx="1" fill="currentColor"/><rect x="9" y="2.5" width="3" height="8.5" rx="1" fill="currentColor"/><rect x="13.5" y="0" width="3" height="11" rx="1" fill="currentColor"/></svg><svg width="15" height="11" viewBox="0 0 15 11"><path d="M7.5 2.2c2.2 0 4.2.8 5.7 2.2l1.1-1.1A9.6 9.6 0 0 0 .7 3.3l1.1 1.1a8 8 0 0 1 5.7-2.2zm0 3.3c1.3 0 2.5.5 3.4 1.3l1.1-1.1a6.4 6.4 0 0 0-9 0l1.1 1.1c.9-.8 2.1-1.3 3.4-1.3zM7.5 8.6l1.9 1.9-1.9 1.9-1.9-1.9z" fill="currentColor"/></svg><svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.5" y="4" width="1.8" height="4" rx=".9" fill="currentColor" opacity=".4"/></svg></span>`;
}

/** One phone: status bar, the screen's blocks, an optional pinned footer and tab bar. */
export function phone(spec: Phone, brand: Brand): string {
  const tabbar = spec.tabbar
    ? `<nav class="tabbar">${spec.tabbar.items.map((name, i) => `<span class="${i === spec.tabbar?.active ? "on" : ""}">${icon(name, 24)}</span>`).join("")}</nav>`
    : "";
  const footer = spec.footer?.length
    ? `<div class="screen-foot" style="padding-bottom:${spec.tabbar ? 92 : 34}px">${spec.footer.map((item) => block(item, brand)).join("")}</div>`
    : "";
  return `<div class="phone ${spec.dark ? "dark" : ""}"><div class="screen"><span class="island"></span><div class="status"><span>9:41</span>${statusIcons()}</div>
    <div class="screen-body">${spec.blocks.map((item) => block(item, brand)).join("")}</div>${footer}${tabbar}<span class="home-ind"></span></div></div>`;
}

const LAYOUT_CSS = `
body{background:var(--backdrop)}
.m-top{position:absolute;top:44px;left:176px;right:176px;display:flex;align-items:center;justify-content:space-between}
.m-eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.65;text-align:right}
.m-headline{font-family:var(--display);font-size:20px;font-weight:700;text-align:right}
.phones{position:absolute;top:150px;left:0;right:0;display:flex;justify-content:center;gap:64px}
.phones > div:nth-child(2){transform:translateY(-34px)}
.p-label{text-align:center;margin-top:16px;font-size:13px;font-weight:600;opacity:.7}
`;

/** Three phones side by side on the brand's backdrop, each labelled with its screen. */
export function mobile(spec: MobileSpec, brand: Brand) {
  const phones = spec.phones.map((item) => `<div>${phone(item, brand)}<div class="p-label">${esc(item.label)}</div></div>`).join("");
  const body = `<div style="color:${spec.headline.ink}"><div class="m-top">${wordmark(brand, 30, spec.headline.ink, spec.headline.ink.toUpperCase() === "#FFFFFF")}<div><div class="m-eyebrow">${esc(spec.headline.eyebrow)}</div><div class="m-headline">${esc(spec.headline.title)}</div></div></div>
    <div class="phones">${phones}</div></div>`;
  return { css: `:root{--backdrop:${spec.backdrop}}${PHONE_CSS}${LAYOUT_CSS}`, body };
}
