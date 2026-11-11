import type { Brand, MobileBlock } from "../types";
import { art } from "./art";
import { sparkline } from "./charts";
import { icon } from "./icons";
import { mark } from "./marks";
import { avatar, esc, toneColour } from "./shell";

export const BLOCK_CSS = `
.m-header{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.m-back{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--p-card);border:1px solid var(--p-line)}
.m-large{font-family:var(--display);font-size:25px;font-weight:750;letter-spacing:-.02em;line-height:1.15}
.m-sub{color:var(--p-muted);font-size:12.5px}
.m-hero{border-radius:22px;padding:18px;background:var(--primary);color:var(--on-primary);margin-bottom:14px;position:relative;overflow:hidden}
.m-hero::after{content:"";position:absolute;right:-40px;top:-50px;width:160px;height:160px;border-radius:50%;background:var(--accent);opacity:.22}
.m-value{font-family:var(--display);font-size:31px;font-weight:750;letter-spacing:-.02em;margin:4px 0 2px}
.m-chips{display:flex;gap:6px;margin-bottom:14px;flex-wrap:nowrap;overflow:hidden}
.m-chip{height:30px;padding:0 13px;display:inline-flex;align-items:center;border-radius:999px;font-size:12.5px;font-weight:600;background:var(--p-card);border:1px solid var(--p-line);white-space:nowrap}
.m-chip.on{background:var(--ink-strong);color:var(--p-bg);border-color:transparent}
.m-section{display:flex;justify-content:space-between;align-items:center;margin:4px 0 8px;font-weight:700;font-size:15px}
.m-section span{font-size:12.5px;font-weight:600;color:var(--primary)}
.m-rows{background:var(--p-card);border:1px solid var(--p-line);border-radius:18px;padding:2px 14px;margin-bottom:14px}
.m-row{display:flex;align-items:center;gap:11px;padding:11px 0;border-bottom:1px solid var(--p-line)}
.m-row:last-child{border-bottom:0}
.m-ico{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none}
.m-t{font-weight:600;font-size:13.5px}
.m-s{font-size:11.5px;color:var(--p-muted)}
.m-bubbles{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
.m-b{max-width:84%;padding:10px 13px;border-radius:18px;font-size:13px;line-height:1.4;background:var(--p-card);border:1px solid var(--p-line);border-bottom-left-radius:6px}
.m-b.user{align-self:flex-end;background:var(--primary);color:var(--on-primary);border-color:transparent;border-radius:18px;border-bottom-right-radius:6px}
.m-goal{background:var(--p-card);border:1px solid var(--p-line);border-radius:16px;padding:12px 14px;margin-bottom:8px}
.m-track{height:8px;border-radius:9px;background:color-mix(in srgb,var(--p-muted) 20%,transparent);margin:8px 0 6px;overflow:hidden}
.m-days{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:14px}
.m-day{border-radius:14px;padding:8px 0;text-align:center;background:var(--p-card);border:1px solid var(--p-line);font-size:11px;color:var(--p-muted)}
.m-day b{display:block;font-size:17px;color:var(--p-ink)}
.m-day.on{background:var(--primary);color:var(--on-primary);border-color:transparent}
.m-day.on b{color:var(--on-primary)}
.m-slots{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:14px}
.m-slot{height:38px;border-radius:12px;display:grid;place-items:center;font-size:13px;font-weight:600;border:1px solid var(--p-line);background:var(--p-card)}
.m-slot.on{border:2px solid var(--primary);color:var(--primary);background:color-mix(in srgb,var(--primary) 8%,var(--p-card))}
.m-card{background:var(--p-card);border:1px solid var(--p-line);border-radius:18px;padding:14px;margin-bottom:14px}
.m-tag{display:inline-block;font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;background:color-mix(in srgb,var(--primary) 11%,transparent);color:var(--primary);margin:6px 4px 0 0}
.m-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.m-opt{display:flex;align-items:center;gap:12px;padding:13px;border-radius:16px;border:1.5px solid var(--p-line);background:var(--p-card);margin-bottom:8px}
.m-opt.on{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 7%,var(--p-card))}
.m-progress{display:flex;gap:5px;margin:2px 0 22px}
.m-progress i{flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,var(--p-muted) 25%,transparent)}
.m-progress i.on{background:var(--primary)}
.m-bars{display:flex;align-items:flex-end;gap:9px;height:110px;margin:6px 0 14px}
.m-bar{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:10.5px;color:var(--p-muted);height:100%;justify-content:flex-end}
.m-bar i{width:100%;border-radius:8px;background:color-mix(in srgb,var(--primary) 22%,transparent)}
.m-bar.on i{background:var(--primary)}
.m-line{display:flex;justify-content:space-between;font-size:13px;padding:5px 0}
.m-toggle{width:42px;height:25px;border-radius:999px;background:color-mix(in srgb,var(--p-muted) 35%,transparent);position:relative;flex:none}
.m-toggle::after{content:"";position:absolute;top:2.5px;left:2.5px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.m-toggle.on{background:var(--primary)}
.m-toggle.on::after{left:19.5px}
.m-input{height:46px;border-radius:14px;border:1px solid var(--p-line);background:var(--p-card);display:flex;align-items:center;gap:9px;padding:0 14px;color:var(--p-muted);font-size:13.5px;margin-bottom:12px}
.m-cta{height:50px;border-radius:16px;background:var(--primary);color:var(--on-primary);display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:15px}
.m-second{text-align:center;font-size:13px;font-weight:600;color:var(--p-muted);margin-top:10px}
`;

function rows(items: Extract<MobileBlock, { kind: "rows" }>["items"], brand: Brand): string {
  return items
    .map((item) => {
      const tint = item.tint ?? `color-mix(in srgb,${brand.primary} 12%,transparent)`;
      const lead = item.art
        ? `<span class="m-ico" style="width:52px;height:52px;border-radius:14px;background:${item.tint ?? "var(--p-bg)"}">${art(item.art, 46)}</span>`
        : item.avatar
          ? avatar(item.avatar, 36)
          : item.icon ? `<span class="m-ico" style="background:${tint};color:${brand.primary}">${icon(item.icon, 18)}</span>`
            : "";
      const toneStyle = item.tone ? `color:${toneColour(item.tone)}` : "";
      const right = item.right
        ? `<div style="text-align:right"><div class="m-t" style="${toneStyle}">${esc(item.right)}</div>${item.rightSub ? `<div class="m-s">${esc(item.rightSub)}</div>` : ""}</div>`
        : "";
      return `<div class="m-row">${lead}<div class="grow"><div class="m-t">${esc(item.title)}</div><div class="m-s">${esc(item.sub)}</div></div>${right}</div>`;
    })
    .join("");
}

export function block(item: MobileBlock, brand: Brand): string {
  switch (item.kind) {
    case "header": {
      if (item.back)
        return `<div class="m-header"><span class="m-back">${icon("chevronLeft", 18)}</span><div class="grow" style="text-align:center;font-weight:700;font-size:16px">${esc(item.title)}${item.sub ? `<div class="m-sub" style="font-weight:500">${esc(item.sub)}</div>` : ""}</div><span class="m-back">${icon(item.action ?? "more", 17)}</span></div>`;
      return `<div class="m-header"><div class="grow"><div class="m-large">${esc(item.title)}</div>${item.sub ? `<div class="m-sub">${esc(item.sub)}</div>` : ""}</div>${item.action ? `<span class="m-back">${icon(item.action, 18)}</span>` : ""}</div>`;
    }
    case "greeting":
      return `<div class="m-header">${avatar(item.name, 40)}<div class="grow"><div class="m-sub">${esc(item.hello)}</div><div style="font-weight:700;font-size:16px">${esc(item.name)}</div></div><span class="m-back">${icon("bell", 18)}</span></div>`;
    case "hero": {
      const chips = item.chips ? `<div class="row" style="gap:6px;margin-top:12px">${item.chips.map((chip) => `<span style="font-size:11.5px;font-weight:600;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.16)">${esc(chip)}</span>`).join("")}</div>` : "";
      const spark = item.spark ? `<div style="margin-top:6px">${sparkline(item.spark, brand.accent, 266, 44)}</div>` : "";
      return `<div class="m-hero"><div style="font-size:12.5px;opacity:.8;font-weight:600">${esc(item.label)}</div><div class="m-value">${esc(item.value)}</div><div style="font-size:12.5px;opacity:.85">${esc(item.sub)}</div>${spark}${chips}</div>`;
    }
    case "chips":
      return `<div class="m-chips">${item.items.map((chip, i) => `<span class="m-chip ${i === item.active ? "on" : ""}">${esc(chip)}</span>`).join("")}</div>`;
    case "section":
      return `<div class="m-section">${esc(item.title)}${item.action ? `<span>${esc(item.action)}</span>` : ""}</div>`;
    case "rows":
      return `<div class="m-rows">${rows(item.items, brand)}</div>`;
    case "bubbles":
      return `<div class="m-bubbles">${item.messages.map((m) => `<div class="m-b ${m.from}">${esc(m.text)}</div>`).join("")}</div>`;
    case "goals":
      return item.items
        .map((goal) => `<div class="m-goal"><div class="row" style="justify-content:space-between"><span class="m-t">${esc(goal.label)}</span><span class="m-s" style="font-weight:600">${goal.value}%</span></div><div class="m-track"><div style="height:100%;width:${goal.value}%;border-radius:9px;background:${goal.color ?? brand.primary}"></div></div><div class="m-s">${esc(goal.meta)}</div></div>`)
        .join("");
    case "days":
      return `<div class="m-days">${item.items.map((day, i) => `<div class="m-day ${i === item.active ? "on" : ""}">${esc(day.day)}<b>${esc(day.date)}</b></div>`).join("")}</div>`;
    case "slots":
      return `<div class="m-slots">${item.items.map((slot, i) => `<div class="m-slot ${i === item.active ? "on" : ""}">${esc(slot)}</div>`).join("")}</div>`;
    case "profile":
      return `<div class="m-card"><div class="row" style="gap:12px">${avatar(item.name, 52)}<div class="grow"><div style="font-weight:700;font-size:15px">${esc(item.name)}</div><div class="m-s">${esc(item.role)}</div><div class="m-s" style="color:var(--p-ink);font-weight:600;margin-top:2px">${icon("star", 12, 'style="color:#E9A23B;fill:#E9A23B;vertical-align:-1px"')} ${esc(item.meta)}</div></div></div><div>${item.tags.map((tag) => `<span class="m-tag">${esc(tag)}</span>`).join("")}</div></div>`;
    case "product": {
      const swatches = item.swatches ? `<div class="row" style="gap:7px">${item.swatches.map((colour, i) => `<span style="width:22px;height:22px;border-radius:50%;background:${colour};box-shadow:0 0 0 ${i === 0 ? "2px var(--p-bg),0 0 0 3.5px var(--p-ink)" : "1px var(--p-line)"}"></span>`).join("")}</div>` : "";
      return `<div style="border-radius:22px;background:${item.tint};height:250px;display:grid;place-items:center;margin-bottom:14px;position:relative">${art(item.art, 190)}<span class="m-back" style="position:absolute;top:12px;right:12px">${icon("heart", 17)}</span></div><div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:6px"><div><div style="font-family:var(--display);font-weight:700;font-size:19px">${esc(item.name)}</div><div class="m-s">${esc(item.note)}</div></div><div style="font-weight:750;font-size:18px">${esc(item.price)}</div></div><div style="margin:10px 0 14px">${swatches}</div>`;
    }
    case "tiles":
      return `<div class="m-tiles">${item.items.map((tile) => `<div><div style="border-radius:16px;background:${tile.tint};height:118px;display:grid;place-items:center">${art(tile.art, 92)}</div><div class="m-t" style="margin-top:6px;font-size:12.5px">${esc(tile.name)}</div><div class="m-s" style="color:var(--p-ink);font-weight:600">${esc(tile.price)}</div></div>`).join("")}</div>`;
    case "options":
      return item.items
        .map((option) => `<div class="m-opt ${option.selected ? "on" : ""}"><span class="m-ico" style="background:color-mix(in srgb,${brand.primary} 12%,transparent);color:${brand.primary}">${icon(option.icon, 18)}</span><div class="grow"><div class="m-t">${esc(option.title)}</div><div class="m-s">${esc(option.sub)}</div></div>${option.selected ? `<span style="color:${brand.primary}">${icon("check", 18)}</span>` : ""}</div>`)
        .join("");
    case "progress":
      return `<div class="m-progress">${Array.from({ length: item.total }, (_, i) => `<i class="${i < item.step ? "on" : ""}"></i>`).join("")}</div>`;
    case "title":
      return `<div style="margin-bottom:18px">${item.eyebrow ? `<div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);margin-bottom:6px">${esc(item.eyebrow)}</div>` : ""}<div class="m-large">${esc(item.title)}</div>${item.body ? `<div class="m-sub" style="font-size:13.5px;margin-top:6px">${esc(item.body)}</div>` : ""}</div>`;
    case "bars": {
      const max = Math.max(...item.values);
      return `<div class="m-bars">${item.values.map((value, i) => `<div class="m-bar ${i === item.active ? "on" : ""}"><i style="height:${(value / max) * 80}%"></i>${esc(item.labels[i] ?? "")}</div>`).join("")}</div>`;
    }
    case "summary":
      return `<div class="m-card">${item.lines.map((line) => `<div class="m-line"><span class="m-s" style="font-size:13px">${esc(line.label)}</span><span>${esc(line.value)}</span></div>`).join("")}<div style="height:1px;background:var(--p-line);margin:8px 0"></div><div class="m-line" style="font-weight:750;font-size:15px"><span>${esc(item.total.label)}</span><span>${esc(item.total.value)}</span></div></div>`;
    case "toggles":
      return `<div class="m-rows">${item.items.map((row) => `<div class="m-row"><div class="grow"><div class="m-t">${esc(row.title)}</div><div class="m-s">${esc(row.sub)}</div></div><span class="m-toggle ${row.on ? "on" : ""}"></span></div>`).join("")}</div>`;
    case "input":
      return `<div class="m-input">${icon(item.icon ?? "search", 17)}${esc(item.placeholder)}</div>`;
    case "cta":
      return `<div class="m-cta">${item.icon ? icon(item.icon, 18) : ""}${esc(item.label)}</div>${item.secondary ? `<div class="m-second">${esc(item.secondary)}</div>` : ""}`;
    case "confirm":
      return `<div style="text-align:center;padding:10px 0 18px"><div style="width:72px;height:72px;border-radius:50%;margin:0 auto 14px;display:grid;place-items:center;background:color-mix(in srgb,${brand.primary} 14%,transparent);color:${brand.primary}">${mark(brand.mark, brand.primary, brand.accent, 44)}</div><div class="m-large" style="font-size:22px">${esc(item.title)}</div><div class="m-sub" style="font-size:13px;margin-top:6px">${esc(item.body)}</div></div><div class="m-card">${item.lines.map((line) => `<div class="m-line"><span class="m-s" style="font-size:13px">${esc(line.label)}</span><b>${esc(line.value)}</b></div>`).join("")}</div>`;
  }
}
