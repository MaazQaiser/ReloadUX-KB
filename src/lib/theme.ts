/**
 * The theme switch's geometry and timing, kept free of the DOM so it can be
 * tested. The new theme is revealed in a circle grown from the button that
 * was pressed, large enough to reach the farthest corner of the screen.
 */

export type Theme = "light" | "dark";

/** Long enough to read as one calm sweep, short enough not to wait for. */
export const THEME_REVEAL_MS = 520;
/** Pulse's system curve (--pulse-ease-out-expo). */
export const THEME_REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/** The radius that covers the whole viewport from (x, y): the distance to its farthest corner. */
export function revealRadius(x: number, y: number, width: number, height: number): number {
  return Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y)));
}

/** The circle's start and end, as clip paths. */
export function revealClipPath({ x, y, width, height }: { x: number; y: number; width: number; height: number }): [string, string] {
  const at = `at ${Math.round(x)}px ${Math.round(y)}px`;
  return [`circle(0px ${at})`, `circle(${revealRadius(x, y, width, height)}px ${at})`];
}

/** A saved choice wins; otherwise the system's. */
export function resolveTheme(saved: string | null, systemDark: boolean): Theme {
  if (saved === "dark" || saved === "light") return saved;
  return systemDark ? "dark" : "light";
}
