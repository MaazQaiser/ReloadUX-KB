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

const percent = (fraction: number) => `${Number((fraction * 100).toFixed(2))}%`;

/**
 * The circle's start and end, as clip paths in percentages of the screen.
 * Pixel values aren't safe here: on a 2x screen Chromium's composited
 * animation of a view transition's snapshot reads them at half scale, so the
 * circle grew from the middle of the top edge instead of the button. A
 * circle's radius percentage is of the box's diagonal over √2.
 */
export function revealClipPath({ x, y, width, height }: { x: number; y: number; width: number; height: number }): [string, string] {
  const at = `at ${percent(x / width)} ${percent(y / height)}`;
  const radius = revealRadius(x, y, width, height) / (Math.hypot(width, height) / Math.SQRT2);
  return [`circle(0% ${at})`, `circle(${percent(radius)} ${at})`];
}

/** A saved choice wins; otherwise the system's. */
export function resolveTheme(saved: string | null, systemDark: boolean): Theme {
  if (saved === "dark" || saved === "light") return saved;
  return systemDark ? "dark" : "light";
}
