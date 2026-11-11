import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state, colorScheme: "light" });

const html = (page: Page) => page.locator("html");
const savedTheme = (page: Page) => page.evaluate(() => localStorage.getItem("theme"));

test("the new theme sweeps in one circle from the toggle, and the page is left clean", async ({ page }) => {
  await page.goto("/projects");
  const toggle = page.getByRole("button", { name: "Switch to dark mode" });
  await expect(toggle).toBeVisible();
  const box = await toggle.boundingBox();

  // Keeps the transition the press starts, so its reveal can be read.
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((update: () => void) => {
      const transition = start(update);
      Object.assign(window, { sweep: transition });
      return transition;
    }) as typeof document.startViewTransition;
  });
  await toggle.click();

  const sweep = await page.evaluate(async () => {
    const transition = (window as { sweep?: ViewTransition }).sweep;
    await transition?.ready;
    const reveal = document
      .getAnimations()
      .map((animation) => animation.effect)
      .find((effect): effect is KeyframeEffect => effect instanceof KeyframeEffect && effect.pseudoElement === "::view-transition-new(root)");
    return {
      started: Boolean(transition),
      switching: document.documentElement.classList.contains("theme-switching"),
      clipPath: reveal?.getKeyframes().map((frame) => String(frame.clipPath)),
      duration: reveal?.getTiming().duration,
    };
  });

  expect(sweep.started).toBe(true);
  expect(sweep.switching).toBe(true);
  expect(sweep.duration).toBe(520);
  // Grows from nothing at the toggle's centre, given as percentages of the screen.
  const viewport = page.viewportSize();
  const percent = (value: number, of: number) => `${Number(((value / of) * 100).toFixed(2))}%`;
  const at = `at ${percent((box?.x ?? 0) + (box?.width ?? 0) / 2, viewport?.width ?? 1)} ${percent((box?.y ?? 0) + (box?.height ?? 0) / 2, viewport?.height ?? 1)}`;
  expect(sweep.clipPath?.[0]).toBe(`circle(0% ${at})`);
  expect(sweep.clipPath?.[1]).toMatch(new RegExp(`^circle\\([\\d.]+% ${at.replace(/\./g, "\\.")}\\)$`));

  await expect(html(page)).toHaveClass(/\bdark\b/);
  await expect(html(page)).not.toHaveClass(/theme-switching/);
  expect(await savedTheme(page)).toBe("dark");
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeFocused();
});

test("quick presses mid-sweep land on the last one", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();

  // Three presses, the second and third before the earlier sweeps have finished.
  await page.evaluate(async () => {
    const press = () => document.querySelector<HTMLButtonElement>('button[aria-label^="Switch to"]')?.click();
    press();
    press();
    await new Promise((resolve) => setTimeout(resolve, 120));
    press();
  });

  await expect(html(page)).toHaveClass(/\bdark\b/);
  await expect(html(page)).not.toHaveClass(/theme-switching/);
  expect(await savedTheme(page)).toBe("dark");
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the theme changes at once, with no sweep", async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();

    const result = await page.evaluate(() => {
      let started = false;
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = ((update: () => void) => {
        started = true;
        return start(update);
      }) as typeof document.startViewTransition;
      document.querySelector<HTMLButtonElement>('button[aria-label="Switch to dark mode"]')?.click();
      document.startViewTransition = start;
      return { started, dark: document.documentElement.classList.contains("dark") };
    });

    expect(result).toEqual({ started: false, dark: true });
    expect(await savedTheme(page)).toBe("dark");
  });
});
