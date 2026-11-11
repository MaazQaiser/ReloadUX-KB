import type { Brand, DetailSpec } from "../types";
import { CONTENT, GAP } from "./dashboard";
import { icon } from "./icons";
import { PANEL_CSS, panel } from "./panels";
import { actions, appShell, avatar, badge, esc, shellCss, wordmark } from "./shell";

const DETAIL_CSS = `
.crumbs{display:flex;align-items:center;gap:6px;color:var(--muted);font-size:13px;margin-bottom:14px}
.crumbs b{color:var(--ink);font-weight:600}
.d-head{display:flex;align-items:center;gap:16px;margin-bottom:20px}
.d-title{font-family:var(--display);font-size:26px;font-weight:700;letter-spacing:-.015em;line-height:1.2}
.d-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:20px}
.d-tab{padding:9px 14px;font-weight:600;color:var(--muted);font-size:13.5px;border-bottom:2px solid transparent;margin-bottom:-1px}
.d-tab.on{color:var(--ink);border-color:var(--primary)}
.stack{display:flex;flex-direction:column;gap:${GAP}px}
.site-top{height:76px;display:flex;align-items:center;padding:0 56px;border-bottom:1px solid var(--line);background:var(--surface)}
.site-steps{display:flex;align-items:center;gap:12px;margin:0 auto;font-size:13.5px;font-weight:600;color:var(--muted)}
.site-step{display:flex;align-items:center;gap:8px}
.site-step i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;border:1.5px solid var(--line)}
.site-step.on{color:var(--ink)}
.site-step.on i{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.site-step.done i{background:var(--ink);border-color:var(--ink);color:var(--surface)}
.site-body{width:1180px;margin:0 auto;padding:32px 0}
`;

function siteSteps(steps: string[], active: number): string {
  return `<div class="site-steps">${steps
    .map((step, index) => {
      const state = index < active ? "done" : index === active ? "on" : "";
      const mark = index < active ? icon("check", 13) : String(index + 1);
      return `<span class="site-step ${state}"><i>${mark}</i>${esc(step)}</span>${index < steps.length - 1 ? `<span style="width:40px;height:1.5px;background:var(--line)"></span>` : ""}`;
    })
    .join("")}</div>`;
}

/** One record: breadcrumb, header, tabs, then a main column and a narrower aside. */
export function detail(spec: DetailSpec, brand: Brand) {
  const site = spec.chrome.kind === "site";
  const width = site ? 1180 : CONTENT;
  const asideWidth = site ? 420 : 360;
  const mainWidth = width - asideWidth - GAP;
  const crumbs = spec.breadcrumb
    ? `<div class="crumbs">${spec.breadcrumb.map((part, i, all) => (i === all.length - 1 ? `<b>${esc(part)}</b>` : `${esc(part)}${icon("chevronRight", 14)}`)).join("")}</div>`
    : "";
  const lead = spec.avatar ? avatar(spec.avatar, 56) : "";
  const sub = spec.subtitle ? `<div class="muted" style="margin-top:3px">${esc(spec.subtitle)}</div>` : "";
  const header = `<div class="d-head">${lead}<div class="grow"><div class="row"><h1 class="d-title">${esc(spec.title)}</h1>${spec.badge ? badge(spec.badge) : ""}</div>${sub}</div>${actions(spec.actions)}</div>`;
  const tabs = spec.tabs
    ? `<div class="d-tabs">${spec.tabs.items.map((tab) => `<span class="d-tab ${tab === spec.tabs?.active ? "on" : ""}">${esc(tab)}</span>`).join("")}</div>`
    : "";
  const columns = `<div style="display:grid;grid-template-columns:${mainWidth}px ${asideWidth}px;gap:${GAP}px;align-items:start">
    <div class="stack">${spec.main.map((item) => panel(item, brand, mainWidth - 40, 220)).join("")}</div>
    <div class="stack">${spec.aside.map((item) => panel(item, brand, asideWidth - 40, 160)).join("")}</div></div>`;
  const content = `${crumbs}${header}${tabs}${columns}`;
  const css = shellCss() + PANEL_CSS + DETAIL_CSS;

  if (spec.chrome.kind === "app") return { css, body: appShell(brand, spec.chrome.nav, content) };
  const steps = spec.chrome.steps ? siteSteps(spec.chrome.steps, spec.chrome.activeStep ?? 0) : "";
  const links = spec.chrome.links.map((link) => `<span style="font-weight:500">${esc(link)}</span>`).join("");
  const body = `<header class="site-top">${wordmark(brand, 34)}${steps}<span class="row" style="gap:22px;font-size:13.5px">${links}<span class="row" style="gap:6px;color:var(--muted)">${icon("lock", 15)}Secure checkout</span></span></header><main class="site-body">${content}</main>`;
  return { css, body };
}
