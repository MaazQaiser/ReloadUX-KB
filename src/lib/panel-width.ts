/**
 * The project drawer's width. By default it takes about half the screen
 * (CSS: `min(56vw, 60rem)`, never under 30rem); a width the person drags or
 * keys in is kept between a readable minimum and enough room for the chat
 * beside it.
 */

/** The narrowest the drawer gets: two columns of facts still fit. */
export const PANEL_MIN = 480;

/** What stays of the chat beside a widened drawer. */
export const CHAT_ROOM = 360;

/** One press of an arrow key on the resize handle. */
export const PANEL_STEP = 32;

/** The widest the drawer can be on this screen. */
export function panelMax(viewport: number): number {
  return Math.max(PANEL_MIN, viewport - CHAT_ROOM);
}

/** A width the person chose, kept inside the range for this screen. */
export function clampPanelWidth(width: number, viewport: number): number {
  return Math.round(Math.min(panelMax(viewport), Math.max(PANEL_MIN, width)));
}

/**
 * The width after a key on the resize handle. The handle is on the drawer's
 * left edge, so ← widens and → narrows; Home and End go to the ends.
 * Null for keys it doesn't use.
 */
export function keyedPanelWidth(key: string, current: number, viewport: number): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampPanelWidth(current + PANEL_STEP, viewport);
    case "ArrowRight":
      return clampPanelWidth(current - PANEL_STEP, viewport);
    case "Home":
      return PANEL_MIN;
    case "End":
      return panelMax(viewport);
    default:
      return null;
  }
}

/** A saved width as stored text, or null when there's none or it isn't a number. */
export function parseStoredWidth(text: string | null): number | null {
  if (!text) return null;
  const width = Number(text);
  return Number.isFinite(width) && width > 0 ? width : null;
}
