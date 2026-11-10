import { expect, test, type Page } from "@playwright/test";
import { signOut, VIEWER } from "./helpers";

// Two real questions at most, well inside the viewer's per-minute limit; the rest are stubbed.
test.use({ storageState: VIEWER.state });

const answers = (page: Page) => page.getByRole("region", { name: "Answer" });
const lastAnswer = (page: Page) => answers(page).last();
const composer = (page: Page) => page.getByLabel("Ask about past projects");
const welcome = (page: Page) => page.getByRole("heading", { level: 1, name: /here to help/ });
/** The tab's saved Ask threads, by key. */
const savedThreads = (page: Page) => page.evaluate(() => Object.keys(sessionStorage).filter((key) => key.includes("ask-thread")));

async function ask(page: Page, question: string) {
  await composer(page).fill(question);
  await composer(page).press("Enter");
}

const ndjson = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

test.describe("the Ask thread", () => {
  test("is still there after leaving Ask and coming back, until New chat", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Have we built any education platforms?" }).click();
    await expect(lastAnswer(page).getByText("Found 4 projects")).toBeVisible();

    // "See all … in Projects", then Back.
    await lastAnswer(page).getByRole("link", { name: "See all 4 in Projects" }).click();
    await expect(page).toHaveURL(/\/projects\?industry=education$/);
    await page.goBack();
    await expect(lastAnswer(page).getByText("Found 4 projects")).toBeVisible();
    await expect(answers(page)).toHaveCount(1);

    // The panel's "Open full record", then the header's home link.
    await lastAnswer(page).getByRole("list", { name: "Matching projects" }).getByRole("button", { name: /^Shiftready/ }).click();
    await page.getByRole("link", { name: "Open full record" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Shiftready" })).toBeVisible();
    await page.getByRole("link", { name: "home", exact: true }).click();
    // Next can keep Ask alive while you're away and show it again exactly as left, panel open; Esc closes it.
    const panel = page.getByRole("dialog", { name: "Shiftready" });
    await expect(panel.or(lastAnswer(page))).toBeVisible();
    await expect(async () => {
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden({ timeout: 1_000 });
    }).toPass();
    await expect(lastAnswer(page).getByText("Found 4 projects")).toBeVisible();

    // A follow-up still knows what came before: "it" could be any of the four.
    await ask(page, "Tell me everything about it");
    await expect(lastAnswer(page).getByText("Which project do you mean?")).toBeVisible();

    // A reload in the same tab keeps it too.
    await page.reload();
    await expect(answers(page)).toHaveCount(2);
    await expect(lastAnswer(page).getByText("Which project do you mean?")).toBeVisible();

    // New chat clears it for good.
    await page.getByRole("button", { name: "New chat" }).click();
    await expect(welcome(page)).toBeVisible();
    await page.reload();
    await expect(welcome(page)).toBeVisible();
    expect(await savedThreads(page)).toEqual([]);
  });

  test("keeps only answers that finished, and signing out forgets it", async ({ page }) => {
    let calls = 0;
    // The first question gets a whole answer; the second never finishes.
    await page.route("**/api/ask", (route) =>
      calls++ === 0
        ? route.fulfill({
            contentType: "application/x-ndjson",
            body: ndjson(
              { type: "answer", verdict: "no", projects: [], records: [] },
              { type: "text", delta: "No kiosk work on record." },
              { type: "done", turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", preview: true },
            ),
          })
        : new Promise(() => {}),
    );
    await page.goto("/");
    await ask(page, "Have we built a kiosk?");
    await expect(lastAnswer(page).getByText("No kiosk work on record.")).toBeVisible();
    await ask(page, "What about a vending machine?");
    await expect(composer(page)).toHaveAttribute("placeholder", "Thinking…");

    await page.reload();
    await expect(answers(page)).toHaveCount(1);
    await expect(lastAnswer(page).getByText("No kiosk work on record.")).toBeVisible();
    await expect(page.getByText("What about a vending machine?")).toHaveCount(0);
    await expect.poll(() => savedThreads(page)).toHaveLength(1);

    // Stubbed, so the shared viewer session stays signed in for the other specs.
    await page.route("**/api/auth/signout", (route) => route.fulfill({ contentType: "text/html", body: "<p>Signed out</p>" }));
    await signOut(page);
    await expect(page.getByText("Signed out")).toBeVisible();
    expect(await savedThreads(page)).toEqual([]);
  });
});
