import type { Brand, MarketingSpec, Product } from "../types";
import { art } from "./art";
import { icon } from "./icons";
import { PHONE_CSS, phone } from "./mobile";
import { avatar, esc, wordmark } from "./shell";

const SITE_CSS = `
body{background:var(--surface)}
.announce{height:36px;display:grid;place-items:center;background:var(--ink);color:var(--surface);font-size:12.5px;font-weight:600;letter-spacing:.01em}
.nav{height:76px;display:flex;align-items:center;gap:40px;padding:0 64px;border-bottom:1px solid var(--line)}
.nav-links{display:flex;gap:28px;font-size:14.5px;font-weight:500}
.hero{display:grid;grid-template-columns:1fr 1fr;gap:48px;padding:40px 64px 36px;align-items:center;background:var(--canvas)}
.eyebrow{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:999px;background:color-mix(in srgb,var(--primary) 10%,transparent);color:var(--primary);font-size:13px;font-weight:650;margin-bottom:20px}
.h1{font-family:var(--display);font-size:58px;line-height:1.02;letter-spacing:-.03em;font-weight:700;margin-bottom:18px}
.lead{font-size:18px;line-height:1.55;color:var(--muted);max-width:520px;margin-bottom:28px}
.big-btn{height:52px;padding:0 24px;border-radius:calc(var(--r) + 2px);font-size:15px;font-weight:650;display:inline-flex;align-items:center;gap:8px}
.proof{display:flex;align-items:center;gap:12px;margin-top:28px;font-size:13.5px;color:var(--muted)}
.proof .avatar{margin-left:-8px;box-shadow:0 0 0 2.5px var(--canvas)}
.collage{display:grid;grid-template-columns:1.25fr 1fr;grid-template-rows:1fr 1fr;gap:16px;height:390px}
.tile{border-radius:calc(var(--r) + 8px);display:grid;place-items:center;position:relative}
.tile-tag{position:absolute;left:16px;bottom:16px;background:var(--surface);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:650;box-shadow:0 6px 18px rgba(0,0,0,.08)}
.section{padding:30px 64px}
.s-head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:22px}
.s-title{font-family:var(--display);font-size:32px;font-weight:700;letter-spacing:-.02em}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.prod-img{height:230px;border-radius:calc(var(--r) + 4px);display:grid;place-items:center;position:relative;margin-bottom:12px}
.prod-badge{position:absolute;top:12px;left:12px;background:var(--surface);border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:700}
.feat{padding:24px;border:1px solid var(--line);border-radius:calc(var(--r) + 4px);background:var(--surface)}
.feat-ic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 12%,transparent);color:var(--primary);margin-bottom:16px}
.logos{display:flex;align-items:center;gap:44px;padding:22px 64px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);color:var(--muted);font-size:13px}
.logos b{font-family:var(--display);font-size:19px;letter-spacing:-.01em;opacity:.75}
.float{position:absolute;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:16px;background:var(--surface);box-shadow:0 18px 40px -12px rgba(20,20,40,.25);font-size:13px;width:250px}
.float-ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 12%,transparent);color:var(--primary);flex:none}
`;

function productCard(product: Product): string {
  const tag = product.tag ? `<span class="prod-badge">${esc(product.tag)}</span>` : "";
  return `<div><div class="prod-img" style="background:${product.tint}">${tag}${art(product.art, 170)}<span style="position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;background:var(--surface);display:grid;place-items:center">${icon("heart", 16)}</span></div>
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div style="font-weight:650;font-size:15px">${esc(product.name)}</div>${product.note ? `<div class="muted" style="font-size:13px">${esc(product.note)}</div>` : ""}</div><div style="font-weight:700;font-size:15px">${esc(product.price)}</div></div></div>`;
}

function heroVisual(spec: MarketingSpec["hero"]["visual"], brand: Brand): string {
  if (spec.kind === "products") {
    const [first, ...rest] = spec.items;
    const tiles = [first, ...rest.slice(0, 2)]
      .filter((item): item is Product => Boolean(item))
      .map((item, i) => `<div class="tile" style="background:${item.tint};${i === 0 ? "grid-row:1/3" : ""}">${art(item.art, i === 0 ? 300 : 150)}${item.tag ? `<span class="tile-tag">${esc(item.tag)}</span>` : ""}</div>`);
    return `<div class="collage">${tiles.join("")}</div>`;
  }
  const positions = ["top:56px;left:0", "top:206px;left:96px", "top:356px;left:24px"];
  const cards = spec.cards
    .map((card, i) => `<div class="float" style="${positions[i] ?? ""}"><span class="float-ic">${icon(card.icon, 18)}</span><div><div style="font-weight:650">${esc(card.title)}</div><div class="muted" style="font-size:12px">${esc(card.sub)}</div></div></div>`)
    .join("");
  return `<div style="position:relative;height:470px"><div style="position:absolute;right:40px;top:0;transform:scale(.72);transform-origin:top right">${phone(spec.phone, brand)}</div>${cards}</div>`;
}

/** A public site: announcement bar, navigation, hero and one section below the fold. */
export function marketing(spec: MarketingSpec, brand: Brand) {
  const announce = spec.announcement ? `<div class="announce">${esc(spec.announcement)}</div>` : "";
  const { hero, section } = spec;
  const proof = hero.proof
    ? `<div class="proof"><span class="row" style="gap:0;padding-left:8px">${["Maya Torres", "Leo Brandt", "Aiko Mori", "Sam Okafor"].map((name) => avatar(name, 30)).join("")}</span><span><b style="color:var(--ink)">${icon("star", 13, 'style="color:#E9A23B;fill:#E9A23B;vertical-align:-1px"')} 4.8</b> · ${esc(hero.proof)}</span></div>`
    : "";
  const secondary = hero.secondary ? `<span class="big-btn" style="border:1px solid var(--line);background:var(--surface)">${icon("play", 15)}${esc(hero.secondary)}</span>` : "";
  const below =
    section.kind === "products"
      ? `<div class="grid4">${section.products.map(productCard).join("")}</div>`
      : `<div style="display:grid;grid-template-columns:repeat(${section.features.length},1fr);gap:20px">${section.features.map((feature) => `<div class="feat"><div class="feat-ic">${icon(feature.icon, 22)}</div><div style="font-weight:700;font-size:17px;margin-bottom:6px">${esc(feature.title)}</div><div class="muted" style="font-size:14px">${esc(feature.body)}</div></div>`).join("")}</div>`;
  const logos = spec.logos ? `<div class="logos"><span>${esc(spec.logos.label)}</span>${spec.logos.names.map((name) => `<b>${esc(name)}</b>`).join("")}</div>` : "";
  const body = `${announce}<header class="nav">${wordmark(brand, 34)}<nav class="nav-links">${spec.links.map((link) => `<span>${esc(link)}</span>`).join("")}</nav><span class="grow"></span>
      <span class="row" style="gap:18px">${icon("search", 20)}${icon("user", 20)}<span class="btn primary" style="height:42px;padding:0 18px;font-size:14px">${esc(spec.cta)}</span></span></header>
    <section class="hero"><div>${hero.eyebrow ? `<span class="eyebrow">${icon("sparkle", 14)}${esc(hero.eyebrow)}</span>` : ""}<h1 class="h1">${esc(hero.title)}</h1><p class="lead">${esc(hero.body)}</p>
      <div class="row" style="gap:12px"><span class="big-btn" style="background:var(--primary);color:var(--on-primary)">${esc(hero.primary)}${icon("arrowRight", 17)}</span>${secondary}</div>${proof}</div>${heroVisual(hero.visual, brand)}</section>
    ${logos}<section class="section"><div class="s-head"><div><div class="s-title">${esc(section.title)}</div>${section.sub ? `<div class="muted" style="margin-top:4px">${esc(section.sub)}</div>` : ""}</div>${section.action ? `<span class="link" style="font-size:14px">${esc(section.action)} →</span>` : ""}</div>${below}</section>`;
  return { css: PHONE_CSS + SITE_CSS, body };
}
