"use client";

import { useSyncExternalStore } from "react";
import { parseStoredWidth } from "@/lib/panel-width";

/**
 * The project drawer's width the person chose, remembered for next time
 * (Primer and Asana keep it; Jira users complain when it resets). Null means
 * the default. Kept in memory too, so resizing still works where the browser
 * blocks storage.
 */

const KEY = "kb-agent:project-panel-width";
const listeners = new Set<() => void>();
let cached: number | null | undefined;

function snapshot(): number | null {
  if (cached === undefined) {
    try {
      cached = parseStoredWidth(window.localStorage.getItem(KEY));
    } catch {
      cached = null;
    }
  }
  return cached;
}

function subscribe(onChange: () => void) {
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cached = undefined;
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function savePanelWidth(width: number | null) {
  cached = width;
  try {
    if (width === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, String(width));
  } catch {
    // Storage is blocked (a private window): the width holds for this visit only.
  }
  for (const listener of listeners) listener();
}

export function usePanelWidth(): number | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
