import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * The project drawer: about half the screen, resizable and remembered, with a
 * jump bar over one scroll of sections (docs: the 12 Nov drawer plan).
 */

const ndjson = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

/**
 * A ready answer with Shiftready's card, so these tests spend none of the per-minute question budget
 * the rest of the suite shares. The drawer itself loads the real record.
 */
async function answerWithShiftready(page: Page) {
  await page.route("**/api/ask", (route) =>
    route.fulfill({
      contentType: "application/x-ndjson",
      body: ndjson(
        {
          type: "answer",
          verdict: "yes",
          projects: [{ slug: "shiftready", name: "Shiftready", industry: "education", product_types: ["dashboard"], why: "A training admin dashboard.", links: [] }],
          records: [{ slug: "shiftready", name: "Shiftready" }],
        },
        { type: "text", delta: "Shiftready." },
        { type: "done", turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9c10", preview: true },
      ),
    }),
  );
}

async function openShiftready(page: Page) {
  await answerWithShiftready(page);
  await page.goto("/");
  await page.getByLabel("Ask about past projects").fill("Have we built any education platforms?");
  await page.getByLabel("Ask about past projects").press("Enter");
  await page.getByRole("list", { name: "Matching projects" }).getByRole("button", { name: /^Shiftready/ }).click();
  const drawer = page.getByRole("dialog", { name: "Shiftready" });
  await expect(drawer.getByRole("navigation", { name: "Project sections" })).toBeVisible();
  return drawer;
}

const drawerWidth = (page: Page) => page.getByRole("dialog").evaluate((element) => Math.round(element.getBoundingClientRect().width));

test("takes about half the screen and jumps to a section from its bar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const drawer = await openShiftready(page);

  expect(await drawerWidth(page)).toBe(Math.round(1280 * 0.56));
  const bar = drawer.getByRole("navigation", { name: "Project sections" });
  // The test record has only its cover screen, so there's no Screens section to jump to.
  await expect(bar.getByRole("link")).toHaveText(["Overview", "Results", "Story", "Scope", "Resources", "Timeline", "Links"]);
  await expect(bar.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "true");
  // What the drawer didn't show before: results, the story, the client-safe text, milestones.
  await expect(drawer.getByText("fewer lapsed certificates")).toBeVisible();
  await expect(drawer.getByText("Client-safe summary")).toBeAttached();
  await expect(drawer.getByText("Audit readout")).toBeAttached();

  await bar.getByRole("link", { name: "Resources" }).click();
  const team = drawer.getByRole("heading", { name: "Resources" });
  await expect(team).toBeFocused();
  await expect(bar.getByRole("link", { name: "Resources" })).toHaveAttribute("aria-current", "true");
  // It scrolls smoothly, so the heading arrives near the top of the drawer's body shortly after.
  const offset = () =>
    team.evaluate((heading) => {
      const body = heading.closest("[data-slot=sheet-body]");
      return body ? Math.round(heading.getBoundingClientRect().top - body.getBoundingClientRect().top) : Number.NaN;
    });
  await expect.poll(offset).toBeLessThan(60);
  expect(await offset()).toBeGreaterThanOrEqual(0);

  // Scrolling back by hand moves the bar with it.
  await drawer.locator("[data-slot=sheet-body]").evaluate((body) => body.scrollTo({ top: 0 }));
  await expect(bar.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "true");
});

test("resizes from its edge with the keyboard, and remembers the width", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const drawer = await openShiftready(page);
  const before = await drawerWidth(page);

  const handle = drawer.getByRole("separator", { name: "Resize the project panel" });
  await handle.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => drawerWidth(page)).toBe(before + 64);
  await expect(handle).toHaveAttribute("aria-valuenow", String(before + 64));

  await page.keyboard.press("Escape");
  await page.getByRole("list", { name: "Matching projects" }).getByRole("button", { name: /^Shiftready/ }).click();
  await expect.poll(() => drawerWidth(page)).toBe(before + 64);

  // Double-click goes back to the default.
  await page.getByRole("separator", { name: "Resize the project panel" }).dblclick();
  await expect.poll(() => drawerWidth(page)).toBe(before);
});

test("on a phone it's the whole screen, with the bar scrolling sideways", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const drawer = await openShiftready(page);
  expect(await drawerWidth(page)).toBe(375);
  await expect(drawer.getByRole("separator")).toBeHidden();
  const overflows = await drawer
    .getByRole("navigation", { name: "Project sections" })
    .locator("ul")
    .evaluate((list) => list.scrollWidth > list.clientWidth);
  expect(overflows).toBe(true);
});
