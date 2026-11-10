import type { Brand, GameSpec } from "../types";
import { icon } from "./icons";
import { mark } from "./marks";
import { avatar, esc } from "./shell";

// The quest map's stops, left to right, climbing towards the peak.
const STOPS: [number, number][] = [
  [180, 720],
  [330, 640],
  [500, 690],
  [660, 590],
  [820, 500],
  [990, 545],
  [1130, 430],
  [1250, 330],
];

/** A seeded generator, so the star field is the same on every render. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function sky(brand: Brand, spec: GameSpec): string {
  const next = random(42);
  const stars = Array.from({ length: 140 }, () => {
    const x = next() * 1440;
    const y = next() * 520;
    const r = next() * 1.4 + 0.3;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.3 + next() * 0.7).toFixed(2)}"/>`;
  }).join("");
  const line = (from: number, to: number) =>
    STOPS.slice(from, to + 1)
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`)
      .join(" ");
  const reached = Math.max(spec.quests.findIndex((quest) => quest.state === "current"), 0);
  return `<svg width="1440" height="900" viewBox="0 0 1440 900" style="position:absolute;inset:0">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${brand.canvas}"/><stop offset=".55" stop-color="#3A1C5C"/><stop offset="1" stop-color="#8A3B5E"/></linearGradient>
      <radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${brand.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${brand.accent}" stop-opacity="0"/></radialGradient>
      <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C66B7A" stop-opacity="0"/><stop offset="1" stop-color="#C66B7A" stop-opacity=".35"/></linearGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#sky)"/>${stars}
    <circle cx="1120" cy="190" r="190" fill="url(#moon)"/><circle cx="1120" cy="190" r="62" fill="#FFE3A8"/><circle cx="1098" cy="176" r="10" fill="#F4CC86"/><circle cx="1138" cy="214" r="7" fill="#F4CC86"/>
    <path d="M0 560 L140 470 L260 520 L420 400 L560 480 L700 360 L860 450 L1000 330 L1150 420 L1300 300 L1440 380 V900 H0Z" fill="#2B1546"/>
    <rect y="380" width="1440" height="300" fill="url(#mist)"/>
    <path d="M0 650 L180 560 L330 610 L480 520 L640 600 L800 500 L960 580 L1120 470 L1260 540 L1440 470 V900 H0Z" fill="#1E0F33"/>
    <path d="M0 760 C240 700 420 760 640 720 S1080 690 1440 640 V900 H0Z" fill="#140A24"/>
    <path d="${line(reached, spec.quests.length - 1)}" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="1 12" stroke-linecap="round" opacity=".45"/>
    <path d="${line(0, reached)}" fill="none" stroke="${brand.accent}" stroke-width="5" stroke-linecap="round" opacity=".9"/>
  </svg>`;
}

function stops(spec: GameSpec, brand: Brand): string {
  return spec.quests
    .map((quest, i) => {
      const [x, y] = STOPS[i] ?? [0, 0];
      const size = quest.state === "current" ? 78 : 56;
      const face =
        quest.state === "done"
          ? `background:linear-gradient(160deg,#FFD58A,${brand.accent});color:${brand.canvas};box-shadow:0 6px 0 #B9741F`
          : quest.state === "current"
            ? `background:linear-gradient(160deg,#FF8FB8,${brand.primary});color:#fff;box-shadow:0 7px 0 #6B1E52,0 0 0 10px rgba(255,143,184,.22),0 0 60px rgba(255,143,184,.6)`
            : `background:#2A1F44;color:rgba(255,255,255,.45);box-shadow:0 6px 0 #160E28`;
      const glyph = quest.state === "done" ? icon("check", 26) : quest.state === "current" ? icon("sword", 32) : icon("lock", 22);
      const starsRow = quest.stars
        ? `<div style="display:flex;gap:2px;justify-content:center;margin-top:6px">${[0, 1, 2].map((s) => icon("star", 15, `style="color:${brand.accent};fill:${s < (quest.stars ?? 0) ? brand.accent : "transparent"}"`)).join("")}</div>`
        : "";
      const label = `<div class="q-label ${quest.state}">${esc(quest.name)}</div>`;
      return `<div class="q" style="left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px"><div class="q-node" style="width:${size}px;height:${size}px;${face}">${glyph}</div>${starsRow}${label}</div>`;
    })
    .join("");
}

const GAME_CSS = `
@font-face{font-family:QL;src:local("Futura-CondensedExtraBold"),local("Futura Condensed ExtraBold")}
body{background:#140A24;color:#fff}
.hud{position:absolute;display:flex;align-items:center;gap:12px}
.glass{background:rgba(20,10,40,.55);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(12px);border-radius:18px}
.ql{font-family:QL,Futura,sans-serif;text-transform:uppercase;letter-spacing:.04em}
.q{position:absolute;display:flex;flex-direction:column;align-items:center}
.q-node{border-radius:50%;display:grid;place-items:center;border:3px solid rgba(255,255,255,.35)}
.q-label{margin-top:8px;font-size:12.5px;font-weight:700;white-space:nowrap;padding:3px 10px;border-radius:999px;background:rgba(20,10,40,.6)}
.q-label.locked{opacity:.55}
.q-label.current{background:#fff;color:#2A1240}
.cur{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 6px 0 14px;font-weight:800;font-size:16px}
.plus{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(160deg,#9BE38B,#3FA34D);box-shadow:0 3px 0 #276B30}
.round{width:58px;height:58px;border-radius:18px;display:grid;place-items:center}
`;

/** A quest map in the studio's art direction: HUD, map stops and the chapter card. */
export function game(spec: GameSpec, brand: Brand) {
  const xp = `<div style="width:180px;height:10px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden;margin-top:6px"><div style="height:100%;width:${spec.player.xp}%;background:linear-gradient(90deg,${brand.accent},#FFE3A8)"></div></div>`;
  const currencies = spec.currencies.map((item) => `<span class="cur glass">${icon(item.icon, 20, `style="color:${brand.accent}"`)}${esc(item.value)}<span class="plus">${icon("plus", 16)}</span></span>`).join("");
  const party = spec.party.map((name) => avatar(name, 40)).join("");
  const body = `${sky(brand, spec)}
    <div class="hud glass" style="top:28px;left:32px;padding:10px 18px 10px 10px">${mark(brand.mark, brand.primary, brand.accent, 52)}<div><div style="font-weight:800;font-size:16px">${esc(spec.player.name)}</div><div style="font-size:12px;opacity:.75">Level ${spec.player.level} · ${spec.player.xp}% to next</div>${xp}</div></div>
    <div class="hud" style="top:30px;left:50%;transform:translateX(-50%);flex-direction:column;gap:0"><div class="ql" style="font-size:44px;line-height:1;text-shadow:0 4px 0 #2A1240">Questline</div><div style="font-size:12px;letter-spacing:.3em;opacity:.7;text-transform:uppercase">Chapter ${spec.chapter.number}</div></div>
    <div class="hud" style="top:30px;right:32px">${currencies}</div>
    ${stops(spec, brand)}
    <div class="hud glass" style="right:32px;bottom:30px;padding:22px 24px;width:500px;flex-direction:column;align-items:flex-start;gap:10px">
      <div style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:${brand.accent};font-weight:700">Chapter ${spec.chapter.number}</div>
      <div class="ql" style="font-size:40px;line-height:1">${esc(spec.chapter.name)}</div>
      <div style="font-size:14px;opacity:.8;line-height:1.5">${esc(spec.chapter.blurb)}</div>
      <div class="row" style="width:100%;margin-top:6px"><span class="row" style="gap:6px">${party}</span><span class="grow"></span>
        <span class="ql" style="height:58px;padding:0 34px;border-radius:18px;display:inline-flex;align-items:center;gap:10px;font-size:26px;color:#2A1240;background:linear-gradient(170deg,#FFE3A8,${brand.accent});box-shadow:0 6px 0 #B9741F">${icon("play", 20, 'style="fill:#2A1240"')}Play</span></div>
    </div>
    <div class="hud" style="left:32px;top:50%;transform:translateY(-50%);flex-direction:column">${(["map", "sword", "gem", "settings"] as const).map((name) => `<span class="round glass">${icon(name, 26)}</span>`).join("")}</div>`;
  return { css: GAME_CSS, body };
}
