import { describe, expect, it } from "vitest";
import { CHAT_ROOM, PANEL_MIN, PANEL_STEP, clampPanelWidth, keyedPanelWidth, panelMax, parseStoredWidth } from "./panel-width";

describe("clampPanelWidth", () => {
  it("keeps a chosen width between the minimum and room for the chat", () => {
    expect(clampPanelWidth(800, 1440)).toBe(800);
    expect(clampPanelWidth(200, 1440)).toBe(PANEL_MIN);
    expect(clampPanelWidth(1400, 1440)).toBe(1440 - CHAT_ROOM);
  });

  it("never goes under the minimum, even on a small screen", () => {
    expect(panelMax(700)).toBe(PANEL_MIN);
    expect(clampPanelWidth(900, 700)).toBe(PANEL_MIN);
  });
});

describe("keyedPanelWidth", () => {
  it("widens with ←, narrows with →, and jumps to the ends with Home and End", () => {
    expect(keyedPanelWidth("ArrowLeft", 700, 1440)).toBe(700 + PANEL_STEP);
    expect(keyedPanelWidth("ArrowRight", 700, 1440)).toBe(700 - PANEL_STEP);
    expect(keyedPanelWidth("Home", 700, 1440)).toBe(PANEL_MIN);
    expect(keyedPanelWidth("End", 700, 1440)).toBe(1440 - CHAT_ROOM);
    expect(keyedPanelWidth("ArrowRight", PANEL_MIN, 1440)).toBe(PANEL_MIN);
    expect(keyedPanelWidth("Enter", 700, 1440)).toBeNull();
  });
});

describe("parseStoredWidth", () => {
  it("reads a saved width, and ignores anything else", () => {
    expect(parseStoredWidth("744")).toBe(744);
    expect(parseStoredWidth(null)).toBeNull();
    expect(parseStoredWidth("wide")).toBeNull();
    expect(parseStoredWidth("-5")).toBeNull();
  });
});
