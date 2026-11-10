import { describe, expect, it } from "vitest";
import { resolveTheme, revealClipPath, revealRadius } from "./theme";

describe("revealRadius", () => {
  it("reaches the farthest corner from where the circle starts", () => {
    expect(revealRadius(0, 0, 300, 400)).toBe(500);
    expect(revealRadius(300, 400, 300, 400)).toBe(500);
    // From the middle, half the diagonal.
    expect(revealRadius(150, 200, 300, 400)).toBe(250);
  });
});

describe("revealClipPath", () => {
  it("grows from nothing at the button to the far corner (bottom left, for a button top right)", () => {
    expect(revealClipPath({ x: 1240.4, y: 31.6, width: 1280, height: 800 })).toEqual(["circle(0px at 1240px 32px)", "circle(1460px at 1240px 32px)"]);
  });
});

describe("resolveTheme", () => {
  it("keeps the person's choice, and otherwise follows the system", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme("purple", false)).toBe("light");
  });
});
