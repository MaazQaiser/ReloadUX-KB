import { expect, test } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * "What we built" tags open the work they name, from the project's own links
 * (lib/tag-links): the live app, the Figma file, the prototype, the Drive
 * folder. Tags without a link stay plain.
 */
test("What we built tags open the project's own links in a new tab", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Ask about past projects").fill("What did we build for Admitly?");
  await page.getByLabel("Ask about past projects").press("Enter");

  const built = page.getByRole("region", { name: "What we built" });
  await expect(built).toBeVisible();

  const webApp = built.getByRole("link", { name: /^web app, Live: Applicant portal/ });
  await expect(webApp).toHaveAttribute("href", "https://example.com/live/admitly");
  await expect(webApp).toHaveAttribute("target", "_blank");
  await expect(webApp).toHaveAttribute("rel", "noopener noreferrer");
  // The name match wins: "dashboard" opens the review dashboard's design, not the applicant portal.
  await expect(built.getByRole("link", { name: /^dashboard, Figma: Review dashboard/ })).toHaveAttribute("href", "https://example.com/figma/admitly-dashboard");
  await expect(built.getByRole("link", { name: /^UX\/UI design, Figma/ })).toHaveAttribute("href", "https://example.com/figma/admitly-portal");
  await expect(built.getByRole("link", { name: /^prototyping, Prototype/ })).toHaveAttribute("href", "https://example.com/proto/admitly");

  // The drawer's Type row carries the same link.
  await page.getByRole("region", { name: "Answer" }).getByRole("button", { name: "Admitly" }).first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("link", { name: /^web app, Live: Applicant portal/ })).toHaveAttribute("href", "https://example.com/live/admitly");
  // Flows aren't work you can open, so they stay plain tags.
  await expect(drawer.getByText("onboarding", { exact: true })).toBeVisible();
  await expect(drawer.getByRole("link", { name: /^onboarding/ })).toHaveCount(0);
});

test("the project page's type tags open the same links", async ({ page }) => {
  await page.goto("/projects/admitly");
  await expect(page.getByRole("list", { name: "Product types" }).getByRole("link", { name: /^web app, Live/ })).toHaveAttribute(
    "href",
    "https://example.com/live/admitly",
  );
});
