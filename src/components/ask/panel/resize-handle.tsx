"use client";

import { useEffect, useRef, useState } from "react";
import { PANEL_MIN, clampPanelWidth, keyedPanelWidth, panelMax } from "@/lib/panel-width";

/**
 * The drawer's left edge as a window splitter: drag it, or focus it and press
 * ← / → (Home and End for the ends), to set the width; double-click goes back
 * to the default. A hairline shows where it is on hover and turns violet while
 * in use. Hidden on phones, where the drawer is the whole screen.
 */
export function ResizeHandle({ onResize, onReset }: { onResize: (width: number) => void; onReset: () => void }) {
  const handle = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [width, setWidth] = useState(PANEL_MIN);
  const [viewport, setViewport] = useState(PANEL_MIN * 2);

  // The drawer's real width, for the handle's value; it changes with the screen and the default too.
  useEffect(() => {
    const panel = handle.current?.parentElement;
    if (!panel) return;
    const observer = new ResizeObserver(() => {
      setWidth(Math.round(panel.getBoundingClientRect().width));
      setViewport(window.innerWidth);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={handle}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the project panel"
      aria-valuemin={PANEL_MIN}
      aria-valuemax={panelMax(viewport)}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={(event) => {
        // No text selection while dragging, and the pointer stays ours past the edge.
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragging.current = true;
      }}
      onPointerMove={(event) => {
        if (dragging.current) onResize(clampPanelWidth(window.innerWidth - event.clientX, window.innerWidth));
      }}
      onPointerUp={(event) => {
        dragging.current = false;
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onDoubleClick={onReset}
      onKeyDown={(event) => {
        // The live width, so quick repeated presses each add a step.
        const current = handle.current?.parentElement?.getBoundingClientRect().width ?? width;
        const next = keyedPanelWidth(event.key, current, window.innerWidth);
        if (next === null) return;
        event.preventDefault();
        onResize(next);
      }}
      className="group absolute inset-y-0 left-0 z-10 hidden w-3 -translate-x-1/2 cursor-col-resize touch-none outline-none sm:block"
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors duration-200 group-hover:bg-foreground/25 group-focus-visible:bg-pulse-accent group-active:bg-pulse-accent"
      />
    </div>
  );
}
