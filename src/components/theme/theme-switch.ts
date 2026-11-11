import { THEME_STORAGE_KEY } from "@/lib/constants";
import { revealClipPath, THEME_REVEAL_EASING, THEME_REVEAL_MS, type Theme } from "@/lib/theme";

/**
 * Switching themes as one change, never in patches. Every element's own
 * colour transition would run on its own clock while borders, shadows and
 * gradients flip at once, which is what made the switch look glitchy; so
 * those transitions are off for the moment of the switch, and the change
 * itself is one view transition: the new theme grows in a circle from the
 * button. Reduced motion, a hidden tab, or a browser without view
 * transitions gets the same clean switch with no animation.
 */

const SWITCHING_CLASS = "theme-switching";
let running: ViewTransition | null = null;
/**
 * The theme last asked for. A sweep's change lands a frame later, so quick presses toggle from this,
 * not from the page; and a sweep that lands late applies this, so the last press always wins.
 */
let wanted: Theme | null = null;

/** Flips the class with every CSS transition off for that frame, so nothing fades on its own clock. */
function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const freeze = document.createElement("style");
  freeze.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(freeze);
  root.classList.toggle("dark", theme === "dark");
  // Reading a style commits the switch before the freeze is lifted.
  void getComputedStyle(root).color;
  requestAnimationFrame(() => requestAnimationFrame(() => freeze.remove()));
}

function save(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode can block storage; the switch still applies for this visit.
  }
}

/**
 * Switches to `theme`, revealed from `origin` (the button's centre) when motion is welcome.
 * `remember` is off for changes that follow the system or another tab.
 */
export function switchTheme(theme: Theme, { origin, remember = true }: { origin?: { x: number; y: number }; remember?: boolean } = {}) {
  wanted = theme;
  if (remember) save(theme);
  // A second press mid-sweep finishes the first at once rather than stacking them.
  running?.skipTransition();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // A hidden tab can't animate, and Chrome may hold a view transition's change until it's shown again.
  const hidden = document.visibilityState !== "visible";
  if (!origin || reduce || hidden || typeof document.startViewTransition !== "function") {
    applyTheme(theme);
    return;
  }
  const root = document.documentElement;
  root.classList.add(SWITCHING_CLASS);
  const transition = document.startViewTransition(() => applyTheme(wanted ?? theme));
  running = transition;
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: revealClipPath({ ...origin, width: window.innerWidth, height: window.innerHeight }) },
        { duration: THEME_REVEAL_MS, easing: THEME_REVEAL_EASING, pseudoElement: "::view-transition-new(root)" },
      );
    })
    // A skipped transition rejects `ready`; the theme has still changed.
    .catch(() => undefined);
  void transition.finished.finally(() => {
    // A newer sweep may have started; it still needs the class.
    if (running !== transition) return;
    running = null;
    root.classList.remove(SWITCHING_CLASS);
  });
}

export const currentTheme = (): Theme => wanted ?? (document.documentElement.classList.contains("dark") ? "dark" : "light");
