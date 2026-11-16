import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * Recent chats and New chat stay within reach however long the chat gets: a
 * rail on large screens, the header on phones, and ⌘/Ctrl+K and
 * ⌘/Ctrl+Shift+O everywhere (chat-actions.tsx).
 */

const ndjson = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";
// A long answer, so two of them make a chat that scrolls well past the first screen.
const LONG = Array.from({ length: 30 }, (_, index) => `Line ${index + 1} of a long answer about past projects.`).join("\n\n");

/** Ready answers, so these tests spend none of the per-minute question budget the suite shares. */
async function answerLong(page: Page) {
  let turn = 0;
  await page.route("**/api/ask", (route) => {
    turn += 1;
    return route.fulfill({
      contentType: "application/x-ndjson",
      body: ndjson(
        { type: "answer", verdict: null, projects: [], records: [] },
        { type: "text", delta: LONG },
        { type: "done", turn_id: `0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9d1${turn}`, preview: true },
      ),
    });
  });
}

async function askTwice(page: Page) {
  const box = page.getByLabel("Ask about past projects");
  for (const question of ["Have we built any education platforms?", "Show me onboarding screens"]) {
    await box.fill(question);
    await box.press("Enter");
    await expect(page.getByText(`You asked: ${question}`)).toBeAttached();
  }
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(2);
}

const onScreen = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).evaluate((button) => {
    const box = button.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= window.innerHeight && box.width > 0;
  });

test("on a large screen the rail stays in reach at the end of a long chat", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await answerLong(page);
  await page.goto("/");
  // Nothing to clear yet: New chat says so instead of doing nothing silently.
  await expect(page.getByRole("button", { name: "New chat" })).toHaveAttribute("aria-disabled", "true");
  await askTwice(page);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(800);
  expect(await onScreen(page, "Recent chats")).toBe(true);
  expect(await onScreen(page, "New chat")).toBe(true);

  // The rail opens Recent chats, and closing it hands focus back.
  const history = page.getByRole("navigation", { name: "Chats" }).getByRole("button", { name: "Recent chats" });
  await history.click();
  await expect(page.getByRole("dialog", { name: "Recent chats" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Recent chats" })).toHaveCount(0);
  await expect(history).toBeFocused();

  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /here to help/ })).toBeVisible();
});

test("the shortcuts open Recent chats and start a new chat", async ({ page }) => {
  await answerLong(page);
  await page.goto("/");
  await askTwice(page);

  await page.keyboard.press("Control+K");
  await expect(page.getByRole("dialog", { name: "Recent chats" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Recent chats" })).toHaveCount(0);

  await page.keyboard.press("Control+Shift+O");
  await expect(page.getByRole("heading", { level: 1, name: /here to help/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0);
});

test("on a phone both sit in the header, and the old row is gone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await answerLong(page);
  await page.goto("/");
  await askTwice(page);

  const header = page.getByRole("banner");
  await expect(header.getByRole("button", { name: "Recent chats" })).toBeVisible();
  await expect(header.getByRole("button", { name: "New chat" })).toBeVisible();
  // The rail is for large screens only, so each button shows once.
  await expect(page.getByRole("button", { name: "Recent chats" })).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Chats" })).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await onScreen(page, "New chat")).toBe(true);
  await header.getByRole("button", { name: "Recent chats" }).click();
  await expect(page.getByRole("dialog", { name: "Recent chats" })).toBeVisible();
});
