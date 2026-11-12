import { expect, test, type Locator, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * The chat's type scale (docs/research/chat-typography-2026.md) holds in a real
 * answer: the project's name leads, the results sit below it, the reading text
 * is body size, and an answer keeps to the scale's six sizes.
 */

const fontSize = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).fontSize);

async function askAboutAdmitly(page: Page) {
  await page.goto("/");
  await page.getByLabel("Ask about past projects").fill("Tell me everything about Admitly");
  await page.getByLabel("Ask about past projects").press("Enter");
  const brief = page.getByRole("region", { name: "Admitly overview" });
  await expect(brief).toBeVisible();
  return brief;
}

test("a project answer reads in one order: name, text, facts and results, captions", async ({ page }) => {
  const brief = await askAboutAdmitly(page);

  expect(await fontSize(brief.getByRole("heading", { name: "Admitly" }))).toBe("24px");
  expect(await fontSize(brief.getByRole("list", { name: "Results" }).locator("li > span").first())).toBe("20px");
  expect(await fontSize(brief.locator("dt").first())).toBe("14px");
  expect(await fontSize(brief.locator("dd").first())).toBe("14px");
  // Section headings are the quote's type in violet, in sentence case; the line above the name is a small label.
  const results = brief.getByRole("heading", { name: "Results" });
  expect(await fontSize(results)).toBe("16px");
  expect(await results.evaluate((heading) => [getComputedStyle(heading).fontStyle, getComputedStyle(heading).textTransform])).toEqual(["italic", "none"]);
  const label = brief.getByText(/^education · delivered/i);
  expect(await fontSize(label)).toBe("12px");
  expect(await label.evaluate((line) => getComputedStyle(line).textTransform)).toBe("capitalize");

  // Sections sit 48px apart: the brief, then the next block.
  const gap = await brief.evaluate((section) => {
    const next = section.nextElementSibling;
    return next ? Math.round(next.getBoundingClientRect().top - section.getBoundingClientRect().bottom) : Number.NaN;
  });
  expect(gap).toBe(48);

  const answer = page.getByRole("region", { name: "Answer" });
  await expect(answer.getByText("Records used:")).toBeVisible();
  // Every piece of text in the answer, by the size it renders at.
  const sizes = await answer.evaluate((region) => {
    const found = new Set<string>();
    for (const element of region.querySelectorAll("*")) {
      const hasText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (hasText && element.getClientRects().length > 0) found.add(getComputedStyle(element).fontSize);
    }
    return [...found].sort();
  });
  expect(sizes.length, `sizes used: ${sizes.join(", ")}`).toBeLessThanOrEqual(6);
  for (const size of sizes) expect(["11px", "12px", "14px", "16px", "20px", "24px"]).toContain(size);
});

test("on a phone the sizes stay and the answer uses the full width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const brief = await askAboutAdmitly(page);

  expect(await fontSize(brief.getByRole("heading", { name: "Admitly" }))).toBe("24px");
  const width = await brief.evaluate((element) => element.getBoundingClientRect().width);
  expect(width).toBeGreaterThanOrEqual(340);
  await expect(page.getByRole("region", { name: "Answer" }).getByRole("img", { name: "reloadux" })).toBeHidden();
});
