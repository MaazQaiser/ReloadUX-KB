"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { THEME_STORAGE_KEY } from "@/lib/constants";
import { resolveTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { currentTheme, switchTheme } from "./theme-switch";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function savedTheme(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Pulse's round ink theme button: sun in light mode, moon in dark. The new
 * theme is revealed in a circle from the button (see theme-switch). Other
 * open tabs follow a change, and someone who never chose follows the system.
 */
export function ThemeToggle({ className }: { className?: string }) {
  // Unknown on the server, so the icon appears only after hydration and the markup matches.
  const isDark = useSyncExternalStore<boolean | undefined>(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => undefined,
  );

  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const theme = resolveTheme(event.newValue, system.matches);
      if (theme !== currentTheme()) switchTheme(theme, { remember: false });
    };
    const onSystem = () => {
      if (savedTheme()) return;
      const theme = resolveTheme(null, system.matches);
      if (theme !== currentTheme()) switchTheme(theme, { remember: false });
    };
    window.addEventListener("storage", onStorage);
    system.addEventListener("change", onSystem);
    return () => {
      window.removeEventListener("storage", onStorage);
      system.removeEventListener("change", onSystem);
    };
  }, []);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    // From the button's centre, whether it was clicked or pressed with the keyboard.
    const box = event.currentTarget.getBoundingClientRect();
    switchTheme(currentTheme() === "dark" ? "light" : "dark", { origin: { x: box.left + box.width / 2, y: box.top + box.height / 2 } });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark === undefined ? "Toggle theme" : `Switch to ${isDark ? "light" : "dark"} mode`}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-pulse-ink text-pulse-surface shadow-pulse-soft transition-transform duration-200 ease-pulse outline-none hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/20 active:scale-92 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {/* Pulse's icon swap: in from a quarter turn, small and faded (06-motion-reference: themeIcon). */}
      {isDark !== undefined &&
        (isDark ? (
          <Moon key="moon" className="size-4 animate-in spin-in-90 zoom-in-60 fade-in-0 duration-250 ease-pulse motion-reduce:animate-none" strokeWidth={1.5} aria-hidden />
        ) : (
          <Sun key="sun" className="size-4 animate-in spin-in-90 zoom-in-60 fade-in-0 duration-250 ease-pulse motion-reduce:animate-none" strokeWidth={1.5} aria-hidden />
        ))}
    </button>
  );
}
