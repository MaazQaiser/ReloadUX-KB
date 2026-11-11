import type { Brand, Cell, Kpi, ListItem, Panel, Table } from "../types";
import { art } from "./art";
import { areaChart, barChart, donut, seriesColor, sparkline } from "./charts";
import { icon } from "./icons";
import { avatar, badColour, badge, button, esc, toneColour } from "./shell";

export const PANEL_CSS = `
.kpis{display:grid;gap:16px;margin-bottom:18px}
.kpi{padding:18px 20px}
.kpi-label{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:13px;font-weight:500}
.kpi-icon{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 13%,transparent);color:var(--emph)}
.kpi-value{font-family:var(--display);font-size:28px;font-weight:700;letter-spacing:-.02em;margin-top:10px;line-height:1.1}
.kpi-foot{display:flex;align-items:flex-end;justify-content:space-between;margin-top:6px;font-size:12.5px}
.delta{font-weight:650;color:var(--tone)}
.legend{display:flex;gap:14px;font-size:12px;color:var(--muted)}
.legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.seg{display:flex;padding:3px;border-radius:9px;background:var(--canvas);border:1px solid var(--line);font-size:12px;font-weight:600}
.seg span{padding:4px 10px;border-radius:6px;color:var(--muted)}
.seg span.on{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.08)}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{text-align:left;font-size:12px;font-weight:600;color:var(--muted);padding:10px 14px;border-bottom:1px solid var(--line);white-space:nowrap;background:color-mix(in srgb,var(--canvas) 60%,var(--surface))}
td{padding:11px 14px;border-bottom:1px solid var(--line);vertical-align:middle}
td:not(:first-child){white-space:nowrap}
tr.sel td{background:color-mix(in srgb,var(--primary) 6%,transparent)}
.num{text-align:right}
.cell-sub{color:var(--muted);font-size:12px}
.check{width:16px;height:16px;border-radius:5px;border:1.5px solid color-mix(in srgb,var(--muted) 60%,transparent);display:inline-grid;place-items:center}
.check.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}
.bar-track{height:7px;border-radius:9px;background:color-mix(in srgb,var(--muted) 16%,transparent);overflow:hidden;flex:1}
.bar-fill{height:100%;border-radius:9px;background:var(--primary)}
.li{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}
.li:last-child{border-bottom:0;padding-bottom:0}
.li-icon{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 13%,transparent);color:var(--emph);flex:none}
.li-title{font-weight:600;font-size:13.5px}
.fields{display:grid;gap:16px 24px}
.f-label{font-size:12px;color:var(--muted);margin-bottom:3px}
.f-value{font-weight:600}
.steps{display:flex;flex-direction:column}
.step{display:flex;gap:14px;position:relative;padding-bottom:18px}
.step:last-child{padding-bottom:0}
.step::after{content:"";position:absolute;left:11px;top:26px;bottom:2px;width:2px;background:var(--line)}
.step:last-child::after{display:none}
.step.done::after{background:var(--primary)}
.step-dot{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;border:2px solid var(--line);background:var(--surface);color:var(--on-primary)}
.step.done .step-dot{background:var(--primary);border-color:var(--primary)}
.step.current .step-dot{border-color:var(--primary);box-shadow:0 0 0 4px color-mix(in srgb,var(--primary) 18%,transparent)}
.step.current .step-dot::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--primary)}
.form{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}
.input{height:40px;border:1px solid var(--line);border-radius:calc(var(--r) - 4px);display:flex;align-items:center;padding:0 12px;gap:8px;background:var(--surface);font-size:13.5px}
.hint{font-size:12px;color:var(--muted);margin-top:4px}
.toggle{width:36px;height:21px;border-radius:999px;background:color-mix(in srgb,var(--muted) 30%,transparent);position:relative;flex:none}
.toggle::after{content:"";position:absolute;top:2.5px;left:2.5px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2)}
.toggle.on{background:var(--primary)}
.toggle.on::after{left:17.5px}
.callout{background:linear-gradient(135deg,color-mix(in srgb,var(--primary) 10%,var(--surface)),var(--surface));}
`;

function cell(value: Cell): string {
  if (typeof value === "string") return esc(value);
  if ("badge" in value) return badge(value.badge);
  if ("progress" in value)
    return `<div class="row" style="gap:10px;min-width:120px"><div class="bar-track"><div class="bar-fill" style="width:${value.progress}%"></div></div><span style="font-size:12px;font-weight:600">${esc(value.label)}</span></div>`;
  if ("actions" in value) return `<div class="row" style="gap:6px;justify-content:flex-end">${value.actions.map((label, i) => button(label, i === 0, "sm")).join("")}</div>`;
  const lead = value.avatar ? avatar(value.avatar, 30) : value.icon ? `<span class="li-icon" style="width:30px;height:30px">${icon(value.icon, 16)}</span>` : "";
  const sub = value.sub ? `<div class="cell-sub">${esc(value.sub)}</div>` : "";
  return `<div class="row" style="gap:10px">${lead}<div><div style="font-weight:${value.strong || lead ? 600 : 400}">${esc(value.text)}</div>${sub}</div></div>`;
}

export function table(spec: Table, checkboxes = false): string {
  const numeric = new Set(spec.numeric ?? []);
  const selected = new Set(spec.selected ?? []);
  const check = (on: boolean) => (checkboxes ? `<td style="width:36px"><span class="check ${on ? "on" : ""}">${on ? icon("check", 12) : ""}</span></td>` : "");
  const head = spec.columns.map((column, i) => `<th class="${numeric.has(i) ? "num" : ""}">${esc(column)}</th>`).join("");
  const rows = spec.rows
    .map((row, r) => `<tr class="${selected.has(r) ? "sel" : ""}">${check(selected.has(r))}${row.map((value, i) => `<td class="${numeric.has(i) ? "num" : ""}">${cell(value)}</td>`).join("")}</tr>`)
    .join("");
  const headCheck = checkboxes ? `<th><span class="check"></span></th>` : "";
  return `<table><thead><tr>${headCheck}${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

export function kpiRow(kpis: Kpi[], brand: Brand): string {
  const cards = kpis.map((kpi) => {
    const lead = kpi.icon ? `<span class="kpi-icon">${icon(kpi.icon, 16)}</span>` : "";
    const tone = kpi.tone ?? "good";
    const spark = kpi.spark ? sparkline(kpi.spark, tone === "bad" ? badColour(brand) : brand.primary, 88, 30) : "";
    const delta = kpi.delta ? `<span class="delta" style="--tone:${toneColour(tone)}">${esc(kpi.delta)}</span>` : "";
    return `<div class="card kpi"><div class="kpi-label">${lead}${esc(kpi.label)}</div><div class="kpi-value">${esc(kpi.value)}</div><div class="kpi-foot"><span>${delta}</span>${spark}</div></div>`;
  });
  return `<div class="kpis" style="grid-template-columns:repeat(${kpis.length},1fr)">${cards.join("")}</div>`;
}

function listItem(item: ListItem): string {
  const lead = item.avatar ? avatar(item.avatar, 36) : item.icon ? `<span class="li-icon">${icon(item.icon, 18)}</span>` : "";
  const sub = item.sub ? `<div class="cell-sub">${esc(item.sub)}</div>` : "";
  const right = item.actions
    ? `<div class="row" style="gap:6px">${item.actions.map((label, i) => button(label, i === 0, "sm")).join("")}</div>`
    : item.badge
      ? badge(item.badge)
      : item.right
        ? `<span style="font-weight:600;font-size:13px">${esc(item.right)}</span>`
        : "";
  return `<div class="li">${lead}<div class="grow"><div class="li-title">${esc(item.title)}</div>${sub}</div>${right}</div>`;
}

function head(title: string, right = ""): string {
  return `<div class="card-head"><div class="card-title">${esc(title)}</div>${right}</div>`;
}

/** Renders one card; `width` is the card's inner width, used to size charts. */
export function panel(spec: Panel, brand: Brand, width: number, chartHeight = 250): string {
  switch (spec.kind) {
    case "list":
      return `<div class="card">${head(spec.title, spec.action ? `<span class="link">${esc(spec.action)}</span>` : "")}${spec.items.map(listItem).join("")}</div>`;
    case "table":
      return `<div class="card" style="padding:0;overflow:hidden">${spec.table.title ? `<div style="padding:18px 20px 4px">${head(spec.table.title, `<span class="link">View all</span>`)}</div>` : ""}${table(spec.table)}</div>`;
    case "chart": {
      const chart = spec.chart;
      const legend = `<div class="legend">${chart.series.map((series, i) => `<span><i style="background:${seriesColor(series.color, brand, i)}"></i>${esc(series.name)}</span>`).join("")}</div>`;
      const options = chart.ranges ?? [];
      const ranges = options.length ? `<div class="seg">${options.map((range, i) => `<span class="${i === options.length - 1 ? "on" : ""}">${esc(range)}</span>`).join("")}</div>` : "";
      const total = chart.total ? `<div class="kpi-value" style="font-size:24px;margin:2px 0 12px">${esc(chart.total)}</div>` : "";
      const sub = chart.subtitle ? `<div class="cell-sub" style="margin-top:-10px;margin-bottom:10px">${esc(chart.subtitle)}</div>` : "";
      const svg = chart.kind === "area" ? areaChart(chart, brand, width, chartHeight) : barChart(chart, brand, width, chartHeight);
      return `<div class="card">${head(chart.title, ranges)}${sub}${total}<div style="margin-bottom:10px">${legend}</div>${svg}</div>`;
    }
    case "donut": {
      const legend = spec.segments
        .map((segment) => `<div class="li" style="padding:8px 0"><i style="width:10px;height:10px;border-radius:3px;background:${segment.color}"></i><span class="grow">${esc(segment.label)}</span><b>${segment.value}</b></div>`)
        .join("");
      return `<div class="card">${head(spec.title)}<div style="display:grid;place-items:center;position:relative;margin:4px 0 12px">${donut(spec.segments, 168, 22, brand.line)}<div style="position:absolute;text-align:center"><div class="kpi-value" style="margin:0;font-size:26px">${esc(spec.center)}</div><div class="cell-sub">${esc(spec.centerSub)}</div></div></div>${legend}</div>`;
    }
    case "bars": {
      const max = Math.max(...spec.items.map((item) => item.value));
      const rows = spec.items
        .map((item) => `<div style="margin-bottom:13px"><div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${esc(item.label)}</span><b>${esc(item.display)}</b></div><div class="bar-track" style="height:8px"><div class="bar-fill" style="width:${(item.value / max) * 100}%;background:${item.color ?? "var(--primary)"}"></div></div></div>`)
        .join("");
      return `<div class="card">${head(spec.title, spec.action ? `<span class="link">${esc(spec.action)}</span>` : "")}${rows}</div>`;
    }
    case "callout":
      return `<div class="card callout"><div class="row" style="align-items:flex-start;gap:14px"><span class="li-icon">${icon(spec.icon, 18)}</span><div class="grow"><div class="li-title" style="font-size:14.5px">${esc(spec.title)}</div><div class="muted" style="font-size:13px;margin:4px 0 12px">${esc(spec.body)}</div>${button(spec.action, true, "sm")}</div></div></div>`;
    case "fields":
      return `<div class="card">${head(spec.title)}<div class="fields" style="grid-template-columns:repeat(${spec.columns ?? 2},1fr)">${spec.fields.map((field) => `<div><div class="f-label">${esc(field.label)}</div><div class="f-value">${esc(field.value)}</div></div>`).join("")}</div></div>`;
    case "steps":
      return `<div class="card">${head(spec.title)}<div class="steps">${spec.steps.map((step) => `<div class="step ${step.state}"><span class="step-dot">${step.state === "done" ? icon("check", 13) : ""}</span><div><div style="font-weight:${step.state === "todo" ? 500 : 650};${step.state === "todo" ? "color:var(--muted)" : ""}">${esc(step.label)}</div><div class="cell-sub">${esc(step.meta)}</div></div></div>`).join("")}</div></div>`;
    case "form":
      return `<div class="card">${head(spec.title)}${spec.sub ? `<div class="muted" style="margin:-8px 0 16px;font-size:13px">${esc(spec.sub)}</div>` : ""}<div class="form">${spec.fields.map(formField).join("")}</div></div>`;
    case "files":
      return `<div class="card">${head(spec.title, `<span class="link">Upload</span>`)}${spec.files.map((file) => listItem({ title: file.name, sub: file.meta, icon: "file", badge: file.badge })).join("")}</div>`;
    case "note":
      return `<div class="card">${head(spec.title)}<p style="font-size:13.5px">${esc(spec.body)}</p>${spec.author ? `<div class="row" style="margin-top:12px;font-size:12.5px">${avatar(spec.author, 24)}<span class="muted">${esc(spec.author)}</span></div>` : ""}</div>`;
    case "order": {
      const items = spec.items
        .map((item) => `<div class="li"><span style="width:64px;height:64px;border-radius:12px;background:${item.tint};display:grid;place-items:center;flex:none">${art(item.art, 56)}</span><div class="grow"><div class="li-title">${esc(item.name)}</div><div class="cell-sub">${esc(item.meta)}</div></div><b>${esc(item.price)}</b></div>`)
        .join("");
      const lines = spec.lines.map((line) => `<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="muted">${esc(line.label)}</span><span>${esc(line.value)}</span></div>`).join("");
      return `<div class="card">${head(spec.title)}${items}<div class="sep" style="margin:14px 0"></div>${lines}<div class="row" style="justify-content:space-between;font-size:17px;font-weight:700;margin:12px 0 16px"><span>${esc(spec.total.label)}</span><span>${esc(spec.total.value)}</span></div><span class="btn primary" style="width:100%;justify-content:center;height:46px;font-size:14px">${icon("lock", 16)}${esc(spec.action)}</span></div>`;
    }
  }
}

function formField(field: Extract<Panel, { kind: "form" }>["fields"][number]): string {
  const span = field.half ? "" : "grid-column:1/-1";
  if (field.type === "toggle")
    return `<div style="${span};display:flex;align-items:center;gap:14px;padding:4px 0"><div class="grow"><div style="font-weight:600">${esc(field.label)}</div><div class="hint">${esc(field.value)}</div></div><span class="toggle ${field.on ? "on" : ""}"></span></div>`;
  if (field.type === "choice")
    return `<div style="${span};display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:calc(var(--r) - 4px);border:1.5px solid ${field.on ? "var(--primary)" : "var(--line)"};background:${field.on ? "color-mix(in srgb,var(--primary) 5%,var(--surface))" : "var(--surface)"}"><span style="width:18px;height:18px;border-radius:50%;border:${field.on ? "5px solid var(--primary)" : "1.5px solid var(--line)"}"></span><div class="grow"><div style="font-weight:600">${esc(field.label)}</div><div class="hint" style="margin:0">${esc(field.value)}</div></div></div>`;
  const trail = field.type === "select" ? icon("chevronDown", 16, 'style="margin-left:auto;color:var(--muted)"') : "";
  const hint = field.hint ? `<div class="hint">${esc(field.hint)}</div>` : "";
  return `<div style="${span}"><div class="f-label" style="font-weight:600;color:var(--ink);margin-bottom:6px">${esc(field.label)}</div><div class="input">${esc(field.value)}${trail}</div>${hint}</div>`;
}
