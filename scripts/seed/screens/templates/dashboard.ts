import type { Brand, DashboardSpec } from "../types";
import { kpiRow, PANEL_CSS, panel } from "./panels";
import { actions, appShell, pageHead, shellCss } from "./shell";

// The content column is the viewport minus the 248px sidebar and 32px padding each side.
export const CONTENT = 1440 - 248 - 64;
export const GAP = 18;
const MAIN = Math.round(((CONTENT - GAP) * 2) / 3);

export function dashboard(spec: DashboardSpec, brand: Brand) {
  const lower = spec.bottom ?? [];
  const lowerWidth = (CONTENT - GAP * (lower.length - 1)) / Math.max(lower.length, 1) - 40;
  const bottom = lower.length
    ? `<div style="display:grid;grid-template-columns:repeat(${lower.length},1fr);gap:${GAP}px;margin-top:${GAP}px">${lower.map((item) => panel(item, brand, lowerWidth, 200)).join("")}</div>`
    : "";
  const content = `${pageHead(spec.title, spec.subtitle, actions(spec.actions))}${kpiRow(spec.kpis, brand)}
    <div style="display:grid;grid-template-columns:${MAIN}px 1fr;gap:${GAP}px;align-items:start">${panel(spec.main, brand, MAIN - 40, 262)}${panel(spec.side, brand, CONTENT - MAIN - GAP - 40)}</div>${bottom}`;
  return { css: shellCss() + PANEL_CSS, body: appShell(brand, spec.nav, content) };
}
