import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

const lastAnswer = (page: Page) => page.getByRole("region", { name: "Answer" }).last();

async function ask(page: Page, question: string) {
  const box = page.getByLabel("Ask about past projects");
  await box.fill(question);
  await box.press("Enter");
}

const ndjson = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

test("a misspelt project name gets 'did you mean', and the fix answers", async ({ page }) => {
  await page.goto("/");
  await ask(page, "Tell me everything about Admitley");
  await expect(lastAnswer(page)).toContainText("Did you mean Admitly?");

  await lastAnswer(page).getByRole("button", { name: "Tell me everything about Admitly" }).click();
  await expect(lastAnswer(page).getByRole("region", { name: "Admitly overview" })).toBeVisible();
});

test.describe("copying an answer", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("warns when it includes an NDA project, with client-safe text one click away", async ({ page }) => {
    let calls = 0;
    // The first answer names Fluentry (NDA); the follow-up goes to the real preview.
    await page.route("**/api/ask", (route) =>
      calls++ === 0
        ? route.fulfill({
            contentType: "application/x-ndjson",
            body: ndjson(
              {
                type: "answer",
                verdict: "yes",
                projects: [{ slug: "fluentry", name: "Fluentry", industry: "education", product_types: ["cross_platform_app"], why: "A speaking-practice app.", links: [], nda: true }],
                records: [{ slug: "fluentry", name: "Fluentry" }],
              },
              { type: "text", delta: "Yes. 1 education project on record." },
              { type: "done", turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", preview: true },
            ),
          })
        : route.fallback(),
    );
    await page.goto("/");
    await ask(page, "Have we built a language app?");

    await lastAnswer(page).getByRole("button", { name: "Copy" }).click();
    await expect(lastAnswer(page)).toContainText("Copied. Fluentry is under NDA, so keep this inside the team.");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Fluentry");

    await lastAnswer(page).getByRole("button", { name: "Get client-safe text for Fluentry" }).click();
    await expect(lastAnswer(page).getByRole("region", { name: "Fluentry, client-safe summary" })).toBeVisible();
  });
});
