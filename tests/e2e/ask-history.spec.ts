import { expect, test, type Page } from "@playwright/test";
import { ALI, VIEWER } from "./helpers";

// Ali keeps saved chats; his three questions have a per-minute limit of their own.
test.use({ storageState: ALI.state });
test.describe.configure({ mode: "serial" });

const composer = (page: Page) => page.getByLabel("Ask about past projects");
const asked = (page: Page) => page.getByText("You asked:");
const panel = (page: Page) => page.getByRole("dialog", { name: "Recent chats" });
const welcome = (page: Page) => page.getByRole("heading", { level: 1, name: /here to help/ });

async function ask(page: Page, question: string) {
  await composer(page).fill(question);
  await composer(page).press("Enter");
}

test("keeps a chat at its own address, to reopen from Recent chats", async ({ page }) => {
  await page.goto("/");
  await ask(page, "Have we built any education platforms?");
  await expect(page.getByText("Found 4 projects")).toBeVisible();
  await expect(page).toHaveURL(/\/\?chat=[a-f0-9]{24}$/);
  const chatUrl = page.url();
  await ask(page, "Who worked on Admitly?");
  await expect(page.getByRole("region", { name: "Who worked on it" }).last()).toBeVisible();

  // Reload, and Back from Projects, keep it.
  await page.reload();
  await expect(asked(page)).toHaveCount(2);
  await page.getByRole("link", { name: "See all 4 in Projects" }).click();
  await expect(page).toHaveURL(/\/projects\?industry=education$/);
  await page.goBack();
  await expect(asked(page)).toHaveCount(2);

  // New chat starts afresh; the old one waits in Recent chats.
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(welcome(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("button", { name: "Recent chats" }).click();
  await panel(page).getByRole("link", { name: /Have we built any education platforms\?/ }).click();
  await expect(page).toHaveURL(chatUrl);
  await expect(asked(page)).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Who worked on it" }).last()).toBeVisible();
});

test("renames a chat, keeps it private, and deletes it only after asking", async ({ page, browser }) => {
  await page.goto("/");
  await ask(page, "Have we built a VR game?");
  await expect(page.getByText("No", { exact: true })).toBeVisible();
  const chatUrl = page.url();

  await page.getByRole("button", { name: "Recent chats" }).click();
  await panel(page).getByRole("button", { name: "More for Have we built a VR game?" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await panel(page).getByLabel("Chat name").fill("VR check for the Questline pitch");
  await panel(page).getByLabel("Chat name").press("Enter");
  await expect(panel(page).getByRole("link", { name: /VR check for the Questline pitch/ })).toBeVisible();
  await expect(panel(page).getByRole("link", { name: /VR check/ })).toHaveAttribute("aria-current", "page");

  // Someone else opening the link gets a new chat, and nothing about whose it was.
  const other = await browser.newContext({ storageState: VIEWER.state });
  const viewer = await other.newPage();
  await viewer.goto(chatUrl);
  await expect(viewer.getByText("That chat isn't available.")).toBeVisible();
  await expect(viewer.getByText("You asked:")).toHaveCount(0);
  await other.close();

  // Delete asks first, with Cancel focused; deleting the open chat starts a new one.
  await panel(page).getByRole("button", { name: "More for VR check for the Questline pitch" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(panel(page).getByText("Delete this chat?")).toBeVisible();
  await expect(panel(page).getByRole("button", { name: "Cancel" })).toBeFocused();
  // Esc cancels the question rather than closing the panel; ask again to go ahead.
  await page.keyboard.press("Escape");
  await expect(panel(page).getByText("Delete this chat?")).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole("button", { name: "More for VR check for the Questline pitch" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await panel(page).getByRole("button", { name: "Delete", exact: true }).click();
  await expect(panel(page).getByText("Delete this chat?")).toHaveCount(0);
  await expect(panel(page).getByRole("link", { name: /VR check/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(welcome(page)).toBeVisible();

  await page.goto(chatUrl);
  await expect(page.getByText("That chat isn't available.")).toBeVisible();
});
