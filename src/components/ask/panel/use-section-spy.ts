"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** A section counts as the one being read once its top passes this share of the panel, up to a cap. */
const READING_SHARE = 0.3;
const READING_CAP = 160;
// A jump that scrolls nowhere fires no scrollend; let go after this.
const JUMP_TIMEOUT_MS = 1500;

/**
 * The section being read in a scroll container, for the drawer's jump bar
 * (the conversation outline's reading-line idea, inside a panel): the last
 * one whose top has passed the reading line, or the last of all at the very
 * end. Measured at most once a frame. A jump marks its section straight away
 * and holds it until the person scrolls again, so a short last section that
 * can't reach the top still shows as chosen.
 */
export function useSectionSpy(root: RefObject<HTMLElement | null>, ids: readonly string[]) {
  const [active, setActive] = useState<string | undefined>(undefined);
  const jumping = useRef(false);
  const signature = ids.join("|");

  useEffect(() => {
    const element = root.current;
    const list = signature ? signature.split("|") : [];
    if (!element || list.length === 0) return;
    let frame = 0;
    let timer = 0;

    const measure = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const line = box.top + Math.min(box.height * READING_SHARE, READING_CAP);
      const atEnd = element.scrollTop > 0 && element.scrollTop + element.clientHeight >= element.scrollHeight - 4;
      let current = list[0];
      for (const id of list) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      setActive(atEnd ? list.at(-1) : current);
    };
    const schedule = () => {
      if (jumping.current || frame) return;
      frame = requestAnimationFrame(measure);
    };
    const settle = () => {
      window.clearTimeout(timer);
      jumping.current = false;
    };
    const onJump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, JUMP_TIMEOUT_MS);
    };

    schedule();
    element.addEventListener("scroll", schedule, { passive: true });
    element.addEventListener("scrollend", settle);
    element.addEventListener("section-jump", onJump);
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      element.removeEventListener("scroll", schedule);
      element.removeEventListener("scrollend", settle);
      element.removeEventListener("section-jump", onJump);
      window.removeEventListener("resize", schedule);
    };
  }, [root, signature]);

  /** Scrolls the section to the top of the panel and moves focus to its heading. */
  const jump = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    jumping.current = true;
    setActive(id);
    root.current?.dispatchEvent(new Event("section-jump"));
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
    target.querySelector<HTMLElement>("h2, h3")?.focus({ preventScroll: true });
  };

  return { active: active ?? ids[0], jump };
}
