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
  it("grows from nothing at the button to the far corner (bottom left, for a button top right), in percentages", () => {
    // 1240/1280 = 96.88%, 32/800 = 4%; the far corner is 1459px away, and the radius base is √(1280² + 800²)/√2 ≈ 1067px.
    expect(revealClipPath({ x: 1240, y: 32, width: 1280, height: 800 })).toEqual(["circle(0% at 96.88% 4%)", "circle(136.7% at 96.88% 4%)"]);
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
