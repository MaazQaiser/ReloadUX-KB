import { describe, expect, it } from "vitest";
import { chatShortcut, shortcutAria, shortcutLabel } from "./chat-shortcuts";

const press = (key: string, keys: Partial<{ metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({
  key,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...keys,
});

describe("chatShortcut", () => {
  it("knows a new chat and past chats, on a Mac and elsewhere", () => {
    expect(chatShortcut(press("O", { metaKey: true, shiftKey: true }))).toBe("new");
    expect(chatShortcut(press("o", { ctrlKey: true, shiftKey: true }))).toBe("new");
    expect(chatShortcut(press("k", { metaKey: true }))).toBe("history");
    expect(chatShortcut(press("K", { ctrlKey: true }))).toBe("history");
  });

  it("ignores typing and other combinations", () => {
    expect(chatShortcut(press("k"))).toBeNull();
    expect(chatShortcut(press("O", { shiftKey: true }))).toBeNull();
    expect(chatShortcut(press("o", { metaKey: true }))).toBeNull();
    expect(chatShortcut(press("k", { metaKey: true, shiftKey: true }))).toBeNull();
    expect(chatShortcut(press("k", { metaKey: true, altKey: true }))).toBeNull();
    expect(chatShortcut(press("n", { metaKey: true }))).toBeNull();
  });
});

describe("shortcutLabel and shortcutAria", () => {
  it("write each shortcut for the keyboard in use, and list both for screen readers", () => {
    expect(shortcutLabel("new", true)).toBe("⇧⌘O");
    expect(shortcutLabel("new", false)).toBe("Ctrl+Shift+O");
    expect(shortcutLabel("history", true)).toBe("⌘K");
    expect(shortcutLabel("history", false)).toBe("Ctrl+K");
    expect(shortcutAria("new")).toBe("Meta+Shift+O Control+Shift+O");
  });
});
