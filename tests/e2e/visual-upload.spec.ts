import { expect, test } from "@playwright/test";
import { MAX_IMAGE_BYTES } from "../../src/lib/image-type";
import { ADMIN } from "./helpers";

test.use({ storageState: ADMIN.state });

// A real 1×1 PNG.
const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
// PNG signature, then padding past the limit: refused by size before anyone looks at the pixels.
const HUGE_PNG = Buffer.concat([TINY_PNG.subarray(0, 8), Buffer.alloc(MAX_IMAGE_BYTES + 1 - 8)]);

test("an editor uploads screenshots one at a time, and an oversized one is turned away", async ({ page }) => {
  const name = `E2E upload ${Date.now().toString(36)}`;
  await page.goto("/projects/new");
  await page.getByRole("textbox", { name: "Project name", exact: true }).fill(name);
  await page.getByRole("combobox", { name: "Industry", exact: true }).selectOption("other");
  await page.getByRole("combobox", { name: "Status", exact: true }).selectOption("delivered");
  await page.getByRole("group", { name: "Product type" }).getByText("web app", { exact: true }).click();
  await page.getByRole("combobox", { name: "Lead designer", exact: true }).selectOption({ label: "Sara Malik" });
  await page.getByRole("textbox", { name: "Summary", exact: true }).fill("A project for the upload test.");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  const uploads: number[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/visuals") && request.method() === "POST") uploads.push(request.postDataBuffer()?.byteLength ?? 0);
  });
  await page.goto(`${new URL(page.url()).pathname}/edit`);
  // The file input only reacts once React has hydrated the page.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Add screenshots").setInputFiles([
    { name: "home.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "poster.png", mimeType: "image/png", buffer: HUGE_PNG },
    { name: "detail.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);

  await expect(page.getByText("2 of 3 added.")).toBeVisible();
  await expect(page.getByText("poster.png is over 4 MB.")).toBeVisible();
  // One request per screenshot that fits; the oversized one never leaves the browser.
  expect(uploads).toHaveLength(2);
});
