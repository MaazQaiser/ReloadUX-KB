import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * Links show where they go on hover or keyboard focus: a card with the place
 * drawn by kind, its host, title and a line about it (link-preview.tsx).
 * Touch has no hover, so a tap simply follows the link.
 */

const card = (page: Page) => page.locator("[data-link-preview]");

async function askForLinks(page: Page) {
  await page.goto("/");
  await page.getByLabel("Ask about past projects").fill("Share the Figma links for Admitly");
  await page.getByLabel("Ask about past projects").press("Enter");
  const links = page.getByRole("region", { name: "Links" });
  await expect(links).toBeVisible();
  return links;
}

test("hovering a link shows its preview, and leaving closes it", async ({ page }) => {
  const links = await askForLinks(page);
  const figma = links.getByRole("link", { name: /^Review dashboard/ });
  await figma.hover();

  await expect(card(page)).toBeVisible();
  await expect(card(page)).toHaveAttribute("data-link-preview", "Figma");
  await expect(card(page)).toContainText("Review dashboard");
  await expect(card(page)).toContainText("example.com");
  // Which screen leads the thumbnail is covered by lib/link-preview's unit tests; the test record has no screens.

  await page.mouse.move(5, 5);
  await expect(card(page)).toHaveCount(0);
});

test("tabbing to a link opens its preview, and Esc closes it", async ({ page }) => {
  const links = await askForLinks(page);
  await links.getByRole("link", { name: /^Project folder/ }).focus();
  await expect(card(page)).toHaveAttribute("data-link-preview", "Drive");
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
});

test("a linked tag previews the live product", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Ask about past projects").fill("What did we build for Admitly?");
  await page.getByLabel("Ask about past projects").press("Enter");
  await page.getByRole("region", { name: "What we built" }).getByRole("link", { name: /^web app, Live/ }).hover();
  await expect(card(page)).toHaveAttribute("data-link-preview", "Live");
  await expect(card(page)).toContainText("Applicant portal");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } });

  test("a tap follows the link with no preview in the way", async ({ page }) => {
    const links = await askForLinks(page);
    const folder = links.getByRole("link", { name: /^Project folder/ });
    const opened = page.context().waitForEvent("page");
    await folder.tap();
    await expect(card(page)).toHaveCount(0);
    expect((await opened).url()).toContain("/drive/admitly");
  });
});
