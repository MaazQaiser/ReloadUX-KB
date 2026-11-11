import { expect, test, type Page } from "@playwright/test";
import { ADMIN, VIEWER } from "./helpers";

// Admin, so a long journey stays clear of the viewer's per-minute question limit.
test.use({ storageState: ADMIN.state });

const lastAnswer = (page: Page) => page.getByRole("region", { name: "Answer" }).last();

async function ask(page: Page, question: string) {
  const box = page.getByLabel("Ask about past projects");
  await box.fill(question);
  await box.press("Enter");
}

const ndjson = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

test.describe("Sehar's journey through the Ask chat", () => {
  test("finds education work, opens one project, and sees who built what", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Have we built any education platforms?" }).click();

    // 1. Every education project, with a way to browse them all.
    let answer = lastAnswer(page);
    await expect(answer.getByText("Yes", { exact: true })).toBeVisible();
    await expect(answer.getByText("Found 4 projects")).toBeVisible();
    const cards = answer.getByRole("list", { name: "Matching projects" });
    for (const name of ["Shiftready", "Fluentry", "Admitly", "Learnloop"]) await expect(cards.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    await expect(answer.getByRole("link", { name: "See all 4 in Projects" })).toHaveAttribute("href", "/projects?industry=education");

    // 2. A follow-up opens one project in full.
    await answer.getByRole("button", { name: "Tell me everything about Shiftready" }).click();
    answer = lastAnswer(page);
    await expect(answer.getByText("Opened Shiftready")).toBeVisible();
    const team = answer.getByRole("region", { name: "Who worked on it" });
    await expect(team.getByText("Delivery lead")).toBeVisible();
    await expect(team.getByText("Mehwish Khan")).toBeVisible();
    await expect(answer.getByRole("region", { name: "Links" }).getByRole("link", { name: /^Dashboard \(Figma/ })).toHaveAttribute("target", "_blank");

    // 3–4. "It" means the project the last answer showed.
    await ask(page, "What did we build, and who worked on it?");
    answer = lastAnswer(page);
    await expect(answer.getByRole("region", { name: "What we built" })).toContainText("front-end code");
    await expect(answer.getByRole("region", { name: "Who worked on it" })).toContainText("Faisal Javed");

    // 5. Something we haven't done gets a No with the closest match.
    await ask(page, "Have we built a VR game?");
    answer = lastAnswer(page);
    await expect(answer.getByText("No", { exact: true })).toBeVisible();
    await expect(answer.getByRole("list", { name: "Closest match" }).getByRole("button", { name: /^Questline/ })).toBeVisible();
    await expect(answer.getByRole("region", { name: "How Questline compares" })).toContainText("Doesn't cover: VR");
  });

  test("asks which project 'it' means, with the choices in the composer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Have we built any education platforms?" }).click();
    await expect(lastAnswer(page).getByText("Found 4 projects")).toBeVisible();

    await ask(page, "Tell me everything about it");
    await expect(lastAnswer(page).getByText("Which project do you mean?")).toBeVisible();
    await page.getByRole("list", { name: "Pick a project" }).getByRole("button", { name: "Admitly" }).click();
    await expect(lastAnswer(page).getByRole("region", { name: "Admitly overview" })).toBeVisible();
  });

  test("gives client-safe text without naming the client", async ({ page }) => {
    await page.goto("/");
    await ask(page, "I need client-safe text about Fluentry for a proposal.");
    const brief = lastAnswer(page).getByRole("region", { name: "Fluentry, client-safe summary" });
    await expect(brief).toContainText("Client-safe");
    await expect(brief).not.toContainText("Fluentry GmbH");
  });

  test("New chat clears the thread", async ({ page }) => {
    await page.goto("/");
    await ask(page, "Have we built a VR game?");
    await expect(lastAnswer(page).getByText("No", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "New chat" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /here to help/ })).toBeVisible();
  });
});

test.describe("when answering goes wrong", () => {
  test("Esc stops an answer on its way", async ({ page }) => {
    // Never answers, so the turn stays in progress until it's stopped.
    await page.route("**/api/ask", () => new Promise(() => {}));
    await page.goto("/");
    await ask(page, "Have we built any education platforms?");
    await expect(page.getByLabel("Ask about past projects")).toHaveAttribute("placeholder", "Thinking…");
    await page.keyboard.press("Escape");
    await expect(lastAnswer(page).getByText(/^Stopped\./)).toBeVisible();
  });

  test("a rate limit counts down from Retry-After", async ({ page }) => {
    await page.route("**/api/ask", (route) =>
      route.fulfill({ status: 429, headers: { "retry-after": "12" }, contentType: "application/json", body: '{"error":"rate_limited","retry_after_s":12}' }),
    );
    await page.goto("/");
    await ask(page, "Have we built any education platforms?");
    await expect(lastAnswer(page).getByRole("alert")).toContainText("faster than I can keep up");
    await expect(lastAnswer(page).getByRole("button", { name: /^Try again in \d+ s$/ })).toBeDisabled();
  });

  test("a network failure keeps the question and offers Try again", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/ask", (route) => (calls++ === 0 ? route.abort("failed") : route.fallback()));
    await page.goto("/");
    await ask(page, "Have we built a VR game?");
    await expect(lastAnswer(page).getByRole("alert")).toContainText("couldn't reach the server");
    await lastAnswer(page).getByRole("button", { name: "Try again" }).click();
    await expect(lastAnswer(page).getByText("No", { exact: true })).toBeVisible();
  });

  test("offline, the composer says so and sending is off", async ({ page, context }) => {
    await page.goto("/");
    await context.setOffline(true);
    await expect(page.getByLabel("Ask about past projects")).toHaveAttribute("placeholder", /You're offline/);
    await page.getByLabel("Ask about past projects").fill("Have we built a VR game?");
    await expect(page.getByRole("button", { name: "Ask" })).toBeDisabled();
    await context.setOffline(false);
  });

  test("an answer cut off mid-stream, and a refused one, explain what happened", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/ask", (route) =>
      route.fulfill({
        contentType: "application/x-ndjson",
        body:
          calls++ === 0
            ? ndjson({ type: "status", label: "Searching projects" })
            : ndjson({ type: "error", message: "That question couldn't be answered. Try rephrasing it.", code: "refused" }),
      }),
    );
    await page.goto("/");
    await ask(page, "Have we built any education platforms?");
    await expect(lastAnswer(page).getByRole("alert")).toContainText("cut off");
    await ask(page, "Have we built a VR game?");
    await expect(lastAnswer(page).getByRole("alert")).toContainText("Try rephrasing it");
  });
});

test.describe("chat states page", () => {
  test("shows admins every state, and is closed to viewers", async ({ page, browser }) => {
    await page.goto("/settings");
    await page.getByRole("link", { name: "Open chat states" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Chat states" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Rate limited" }).getByRole("alert")).toContainText("faster than I can keep up");

    const context = await browser.newContext({ storageState: VIEWER.state });
    const viewer = await context.newPage();
    await viewer.goto("/settings/chat-states");
    await expect(viewer).toHaveURL(/\/forbidden$/);
    await context.close();
  });
});
