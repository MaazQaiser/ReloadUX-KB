import type { BoardSpec, Brand } from "../types";
import { icon } from "./icons";
import { mark } from "./marks";
import { badge, esc, wordmark } from "./shell";

const BOARD_CSS = `
@font-face{font-family:QL;src:local("Futura-CondensedExtraBold"),local("Futura Condensed ExtraBold")}
body{padding:40px 48px;background:var(--canvas)}
.b-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:26px}
.b-grid{display:grid;grid-template-columns:420px 1fr;grid-template-rows:300px 470px;gap:20px}
.b-panel{border-radius:22px;background:var(--surface);border:1px solid var(--line);padding:24px;position:relative;overflow:hidden}
.b-label{font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:16px}
.swatches{display:grid;gap:12px;height:212px}
.swatch{border-radius:16px;padding:14px;display:flex;flex-direction:column;justify-content:flex-end;font-size:12.5px;border:1px solid rgba(0,0,0,.06)}
.swatch b{font-size:14px}
.scale-row{display:flex;align-items:baseline;gap:16px;padding:9px 0;border-bottom:1px solid var(--line)}
.scale-row:last-child{border-bottom:0}
.scale-meta{width:84px;flex:none;font-size:11.5px;color:var(--muted)}
.comp-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px 28px}
.app-icon{width:96px;height:96px;border-radius:24px;display:grid;place-items:center;box-shadow:0 14px 30px -12px rgba(0,0,0,.5)}
.medal{width:86px;height:96px;display:grid;place-items:center}
`;

type Showcase = BoardSpec["showcase"];

function components(spec: Extract<Showcase, { kind: "components" }>, brand: Brand): string {
  const field = (item: (typeof spec.fields)[number]) =>
    `<div><div style="font-size:12.5px;font-weight:600;margin-bottom:6px">${esc(item.label)}</div><div style="height:40px;border:1px solid var(--line);border-radius:calc(var(--r) - 2px);display:flex;align-items:center;padding:0 12px;gap:8px;font-size:13.5px">${esc(item.value)}${item.select ? icon("chevronDown", 16, 'style="margin-left:auto;color:var(--muted)"') : ""}</div></div>`;
  const [primary, secondary, ghost] = spec.buttons;
  const grid = "display:grid;grid-template-columns:2fr 1.2fr 1fr 1fr;padding:11px 16px;align-items:center";
  const [first, ...cells] = spec.row.cells;
  return `<div class="comp-grid">
    <div><div class="b-label">Buttons</div><div class="row" style="gap:10px;flex-wrap:wrap"><span class="btn primary">${icon("file", 15)}${esc(primary)}</span><span class="btn">${esc(secondary)}</span><span class="btn" style="border-color:transparent;color:var(--primary)">${esc(ghost)}</span></div></div>
    <div><div class="b-label">Status</div><div class="row" style="gap:8px;flex-wrap:wrap">${spec.badges.map(badge).join("")}</div></div>
    ${spec.fields.map(field).join("")}
    <div style="grid-column:1/-1"><div class="b-label">Table row</div><div style="border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:13px">
      <div style="${grid};background:var(--canvas);color:var(--muted);font-weight:600;font-size:12px">${spec.row.columns.map((column) => `<span>${esc(column)}</span>`).join("")}</div>
      <div style="${grid};border-top:1px solid var(--line)"><span><b>${esc(first)}</b><div class="muted" style="font-size:12px">${esc(spec.row.sub)}</div></span>${cells.map((value) => `<span>${esc(value)}</span>`).join("")}<span>${badge(spec.row.badge)}</span></div></div></div>
    <div class="row" style="gap:12px"><span style="width:40px;height:24px;border-radius:999px;background:var(--primary);position:relative"><span style="position:absolute;right:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff"></span></span><span style="font-size:13px">${esc(spec.toggle)}</span></div>
    <div class="row" style="gap:0;border:1px solid var(--line);border-radius:10px;padding:3px;width:max-content;font-size:12.5px;font-weight:600">${spec.tabs.map((tab, i) => `<span style="padding:5px 12px;border-radius:7px;${i === 0 ? `background:${brand.primary};color:${brand.onPrimary}` : "color:var(--muted)"}">${esc(tab)}</span>`).join("")}</div>
  </div>`;
}

function identity(spec: Extract<Showcase, { kind: "identity" }>, brand: Brand): string {
  const icons = spec.icons
    .map((name) => `<span style="width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.06);color:${brand.accent}">${icon(name, 26)}</span>`)
    .join("");
  const medal = (fill: string, stars: number) =>
    `<span class="medal"><svg width="86" height="96" viewBox="0 0 32 32">${`<path d="M16 2 28 6.5v8.5c0 7.5-5.2 12.5-12 15-6.8-2.5-12-7.5-12-15V6.5z" fill="${fill}" stroke="${brand.accent}" stroke-width="1.2"/>`}${Array.from({ length: stars }, (_, i) => `<circle cx="${16 + (i - (stars - 1) / 2) * 5}" cy="16" r="1.8" fill="${brand.accent}"/>`).join("")}</svg></span>`;
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px">
    <div><div class="b-label">App icon</div><div class="row" style="gap:16px">
      <span class="app-icon" style="background:${brand.canvas}">${mark(brand.mark, brand.primary, brand.accent, 64)}</span>
      <span class="app-icon" style="background:${brand.accent}">${mark(brand.mark, brand.canvas, "#fff", 64)}</span>
      <span class="app-icon" style="background:linear-gradient(160deg,${brand.primary},${brand.canvas})">${mark(brand.mark, brand.canvas, brand.accent, 64)}</span></div></div>
    <div><div class="b-label">Achievement badges</div><div class="row" style="gap:6px">${medal("#3A1C5C", 1)}${medal(brand.primary, 2)}${medal("#6B4A12", 3)}</div></div>
    <div style="grid-column:1/-1"><div class="b-label">Icon set</div><div class="row" style="gap:12px">${icons}</div></div>
    <div style="grid-column:1/-1"><div class="b-label">Pattern</div><div style="height:84px;border-radius:16px;background:${brand.primary};display:flex;gap:22px;align-items:center;padding:0 20px;overflow:hidden">${Array.from({ length: 14 }, (_, i) => `<span style="opacity:${i % 2 ? 0.45 : 0.9};transform:rotate(${i % 2 ? 12 : -8}deg)">${mark(brand.mark, brand.canvas, brand.accent, 44)}</span>`).join("")}</div></div>
  </div>`;
}

/** A brand or design-system board: logo, colours, type scale and the system in use. */
export function board(spec: BoardSpec, brand: Brand) {
  const swatches = spec.colors
    .map((colour) => `<div class="swatch" style="background:${colour.hex};color:${colour.ink}"><b>${esc(colour.name)}</b><span style="opacity:.8">${esc(colour.hex)}</span></div>`)
    .join("");
  const scale = spec.type.scale
    .map((row) => `<div class="scale-row"><span class="scale-meta">${esc(row.label)}<br>${row.size}/${row.weight}</span><span style="font-family:${row.label.startsWith("Display") || row.label.startsWith("Heading") ? esc(spec.type.display) : "var(--font)"};font-size:${row.size}px;font-weight:${row.weight};line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(row.text)}</span></div>`)
    .join("");
  const reversed = spec.dark ? brand.canvas : "#fff";
  const body = `<div class="b-head">${wordmark(brand, 44)}<div class="row" style="gap:12px"><span class="muted" style="font-weight:600">${esc(spec.kind)}</span><span class="pill" style="--tone:var(--primary)">${esc(spec.version)}</span></div></div>
    <div class="b-grid">
      <div class="b-panel" style="background:${brand.primary};border:0;color:${brand.onPrimary}"><div class="b-label" style="color:inherit;opacity:.7">Logo</div>
        <div style="display:grid;place-items:center;height:150px">${mark(brand.mark, reversed, brand.accent, 112)}</div>
        <div class="row" style="justify-content:space-between;margin-top:6px"><span class="display" style="font-size:24px;font-weight:700">${esc(brand.name)}</span><span style="font-size:12px;opacity:.75">Clear space = mark height ÷ 4</span></div></div>
      <div class="b-panel"><div class="b-label">Colour</div><div class="swatches" style="grid-template-columns:repeat(${spec.colors.length},1fr)">${swatches}</div></div>
      <div class="b-panel"><div class="b-label">Typography</div><div class="row" style="align-items:flex-end;gap:18px;margin-bottom:12px"><span style="font-family:${esc(spec.type.display)};font-size:84px;line-height:.9;font-weight:700">Aa</span><div><div style="font-weight:700;font-size:16px">${esc(spec.type.family)}</div><div class="muted" style="font-size:12.5px">Display and interface type</div></div></div>${scale}</div>
      <div class="b-panel"><div class="b-label">${spec.showcase.kind === "components" ? "Components" : "Identity in use"}</div>${spec.showcase.kind === "components" ? components(spec.showcase, brand) : identity(spec.showcase, brand)}</div>
    </div>`;
  return { css: BOARD_CSS, body: `<div class="b-root">${body}</div>` };
}
