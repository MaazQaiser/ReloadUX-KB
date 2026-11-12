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
                projects: [{ slug: "fluentry", name: "Fluentry", industry: "education", product_types: ["cross_platform_app"], why: "A speaking-practice app.", links: [], nda: true, source: "mock" }],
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

test("screens open in the image viewer, step with the arrow keys, and close back to the thumbnail", async ({ page }) => {
  const screen = (n: number, name: string) => ({ slug: "admitly", name: "Admitly", url: `/api/files/projects/admitly/0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b1${n}.jpg`, caption: name, flow: "onboarding", nda: false });
  await page.route("**/api/ask", (route) =>
    route.fulfill({
      contentType: "application/x-ndjson",
      body: ndjson(
        { type: "answer", verdict: null, projects: [], records: [{ slug: "admitly", name: "Admitly" }] },
        { type: "blocks", blocks: [{ kind: "screens", items: [screen(0, "Applicant portal"), screen(1, "Review dashboard")], total: 2 }] },
        { type: "text", delta: "2 onboarding screens: Admitly." },
        { type: "done", turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", preview: true },
      ),
    }),
  );
  await page.goto("/");
  await ask(page, "Show me onboarding screens");

  const thumbnail = lastAnswer(page).getByRole("button", { name: "View Applicant portal" });
  await thumbnail.click();
  const viewer = page.getByRole("dialog", { name: "Applicant portal" });
  await expect(viewer).toBeVisible();
  await expect(viewer.getByText("1 of 2")).toBeVisible();
  await expect(viewer.getByRole("link", { name: "Open full size in a new tab" })).toHaveAttribute("target", "_blank");

  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog", { name: "Review dashboard" }).getByText("2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Show at actual size" }).click();
  await expect(page.getByRole("button", { name: "Fit to screen" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(thumbnail).toBeFocused();
});

