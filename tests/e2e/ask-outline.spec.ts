import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

const QUESTIONS = ["Have we built any education platforms?", "Have we built a VR game?", "Which projects did Sara Malik lead?", "Show me onboarding screens"];

const outline = (page: Page) => page.getByRole("navigation", { name: "Conversation outline" });
const turns = (page: Page) => page.getByRole("list", { name: "Conversation" }).locator(":scope > li");

/** Asks and waits for the answer to finish, so the next question isn't sent mid-answer. */
async function ask(page: Page, question: string, answered: number) {
  const box = page.getByLabel("Ask about past projects");
  await box.fill(question);
  await box.press("Enter");
  await expect(page.getByRole("button", { name: "Copy" })).toHaveCount(answered);
}

test("a long chat gets an outline: preview a question, jump to it, by mouse or keyboard", async ({ page }) => {
  await page.goto("/");
  await ask(page, QUESTIONS[0] ?? "", 1);
  await ask(page, QUESTIONS[1] ?? "", 2);
  // Two questions fit on a screen or two: no outline yet.
  await expect(outline(page)).toHaveCount(0);

  await ask(page, QUESTIONS[2] ?? "", 3);
  await ask(page, QUESTIONS[3] ?? "", 4);
  const lines = outline(page).getByRole("button");
  await expect(lines).toHaveCount(4);
  // At the end of the chat, the newest question is the one on screen.
  await expect(lines.nth(3)).toHaveAttribute("aria-current", "true");

  // Hover previews the exchange; a click goes there and focus follows.
  await lines.nth(0).hover();
  await expect(outline(page)).toContainText("Question 1 of 4");
  await expect(outline(page)).toContainText("Have we built any education platforms?");
  await lines.nth(0).click();
  await expect(turns(page).nth(0)).toBeFocused();
  await expect(turns(page).nth(0)).toBeInViewport();
  await expect(lines.nth(0)).toHaveAttribute("aria-current", "true");

  // One tab stop; arrows move between questions and Enter jumps.
  await lines.nth(0).focus();
  await page.keyboard.press("ArrowDown");
  await expect(lines.nth(1)).toBeFocused();
  await expect(outline(page)).toContainText("Question 2 of 4");
  await page.keyboard.press("Enter");
  await expect(turns(page).nth(1)).toBeFocused();
  await expect(lines.nth(1)).toHaveAttribute("aria-current", "true");
  await expect(outline(page).locator('button[tabindex="0"]')).toHaveCount(1);

  // Narrow screens keep "Jump to latest" instead.
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(outline(page)).toBeHidden();
});
