import type { Brand, ScreenSpec } from "./types";
import { board } from "./templates/board";
import { chatbot } from "./templates/chatbot";
import { dashboard } from "./templates/dashboard";
import { detail } from "./templates/detail";
import { game } from "./templates/game";
import { inbox, list } from "./templates/list";
import { marketing } from "./templates/marketing";
import { mobile } from "./templates/mobile";
import { documentHtml } from "./templates/shell";

/**
 * The screen templates, reused across projects: web dashboard, list, inbox,
 * detail, chat, three-phone mobile set, marketing page, game screen and a
 * brand or design-system board. Each returns a self-contained HTML page
 * (inline CSS and SVG, no network) in the project's own brand.
 */
export function renderScreenHtml(spec: ScreenSpec, brand: Brand): string {
  const page = pick(spec, brand);
  return documentHtml(brand, page.css, page.body);
}

function pick(spec: ScreenSpec, brand: Brand): { css: string; body: string } {
  switch (spec.template) {
    case "dashboard":
      return dashboard(spec, brand);
    case "list":
      return list(spec, brand);
    case "inbox":
      return inbox(spec, brand);
    case "detail":
      return detail(spec, brand);
    case "chatbot":
      return chatbot(spec, brand);
    case "mobile":
      return mobile(spec, brand);
    case "marketing":
      return marketing(spec, brand);
    case "game":
      return game(spec, brand);
    case "board":
      return board(spec, brand);
  }
}
