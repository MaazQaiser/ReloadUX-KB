import { expect, test, type Page } from "@playwright/test";
import { ALI, SEHAR, VIEWER } from "./helpers";

const bar = (page: Page) => page.getByRole("region", { name: "Sehar's journey controls" });
const composer = (page: Page) => page.getByLabel("Ask about past projects");
const lastAnswer = (page: Page) => page.getByRole("region", { name: "Answer" }).last();

async function startTour(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /^Watch Sehar's journey/ }).click();
  await expect(bar(page)).toContainText("Sehar has a call");
}

// Guided tours are not offered on the home Ask screen anymore (chat-states still documents them).
test.describe.skip("Sehar's guided tour", () => {
  // Any viewer can watch it.
  test.use({ storageState: VIEWER.state });

  test("types each question itself, presses the chip it means, and moves on", async ({ page }) => {
    await startTour(page);

    // Step 1 types itself in as Sehar, then sends.
    await expect(bar(page)).toContainText("Step 1 of 11", { timeout: 10_000 });
    await expect(page.getByText("Sehar is typing")).toBeVisible();
    await expect(composer(page)).toHaveValue(/^Have we/);
    await expect(lastAnswer(page).getByText("Found 4 projects")).toBeVisible();

    // Next skips the reading time; step 2 asks back which project "it" is.
    await bar(page).getByRole("button", { name: "Next step" }).click();
    await expect(bar(page)).toContainText("Step 2 of 11");
    await expect(lastAnswer(page).getByText("Which project do you mean?")).toBeVisible({ timeout: 20_000 });

    // Step 3 presses the Admitly chip in the composer.
    await expect(lastAnswer(page).getByRole("region", { name: "Admitly overview" })).toBeVisible({ timeout: 25_000 });
    await expect(bar(page)).toContainText("Step 3 of 11");
  });

  test("pauses and resumes, and gives way when you type", async ({ page }) => {
    await startTour(page);

    // Esc pauses, and a paused tour doesn't move on.
    await page.keyboard.press("Escape");
    await expect(bar(page)).toContainText("Paused.");
    await page.waitForTimeout(4_500);
    await expect(bar(page)).toContainText("Starting");
    await bar(page).getByRole("button", { name: "Resume tour" }).click();

    // Pause and Resume from the bar too.
    await bar(page).getByRole("button", { name: "Pause tour" }).click();
    await expect(bar(page)).toContainText("Paused.");
    await bar(page).getByRole("button", { name: "Resume tour" }).click();

    // Typing takes over: the tour stops typing and waits.
    await expect(page.getByText("Sehar is typing")).toBeVisible({ timeout: 10_000 });
    await composer(page).pressSequentially("x");
    await expect(bar(page)).toContainText("You're typing, so the tour is paused.");
    const typed = await composer(page).inputValue();
    await page.waitForTimeout(1_500);
    await expect(composer(page)).toHaveValue(typed);

    // Exit keeps what you typed.
    await bar(page).getByRole("button", { name: "Exit tour" }).click();
    await expect(bar(page)).toBeHidden();
    await expect(composer(page)).toHaveValue(typed);
  });
});

test.describe.skip("a whole guided tour", () => {
  test.use({ storageState: SEHAR.state });

  test("plays every step, rehearses a dropped connection, then hands over the composer", async ({ page }) => {
    test.setTimeout(150_000);
    await startTour(page);
    const finished = page.getByRole("heading", { name: "That was Sehar's journey" });
    const next = bar(page).getByRole("button", { name: /^(Next step|Skip this step)$/ });

    // Next whenever it's on, so the run takes seconds rather than minutes, until the rehearsed failure.
    async function skipUntil(done: () => Promise<boolean>) {
      for (let tries = 0; tries < 400 && !(await done()); tries++) {
        if (await next.isEnabled().catch(() => false)) await next.click({ timeout: 1_000 }).catch(() => {});
        await page.waitForTimeout(250);
      }
    }

    await skipUntil(() => bar(page).filter({ hasText: "Step 10 of 11" }).isVisible());
    // Step 10: the connection "drops", nothing is lost, and the tour presses Try again by itself.
    await expect(lastAnswer(page).getByRole("alert")).toContainText("couldn't reach the server", { timeout: 20_000 });
    await expect(lastAnswer(page)).toContainText("Ayesha Noor", { timeout: 20_000 });

    await skipUntil(() => finished.isVisible());
    await expect(finished).toBeFocused();
    await expect(page.getByRole("list", { name: "What you saw" }).getByRole("listitem")).toHaveCount(11);
    // Viewers don't get the link to the admin-only states page.
    await expect(page.getByRole("link", { name: "See every state" })).toHaveCount(0);

    await page.getByRole("button", { name: "Ask your own question" }).click();
    await expect(finished).toBeHidden();
    await expect(composer(page)).toBeFocused();
  });
});

test.describe.skip("Ali's guided tour", () => {
  // Tour runs aren't saved as chats, so Ali's Recent chats stay the saved-chats spec's own.
  test.use({ storageState: ALI.state });

  test("plays a designer's journey, typed in as Ali", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Watch Ali's journey/ }).click();
    const aliBar = page.getByRole("region", { name: "Ali's journey controls" });
    await expect(aliBar).toContainText("Ali is starting a healthcare onboarding project");

    await expect(aliBar).toContainText("Step 1 of 8", { timeout: 10_000 });
    await expect(page.getByText("Ali is typing")).toBeVisible();
    await expect(composer(page)).toHaveValue(/^Show me/);
    // e2e seeds no screens, so the first answer is the designed "nothing matches" for screens.
    await expect(lastAnswer(page)).toContainText("onboarding screens from healthcare projects", { timeout: 15_000 });

    await aliBar.getByRole("button", { name: "Next step" }).click();
    await expect(aliBar).toContainText("Step 2 of 8");
    await aliBar.getByRole("button", { name: "Exit tour" }).click();
    await expect(aliBar).toBeHidden();
  });
});

