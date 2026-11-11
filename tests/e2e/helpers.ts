import { expect, type Page } from "@playwright/test";

export const ADMIN = { email: "admin@reloadux.com", state: "playwright/.auth/admin.json" };
export const VIEWER = { email: "viewer@reloadux.com", state: "playwright/.auth/viewer.json" };
/** A viewer for the whole guided tour: its 10 questions get their own per-minute limit. */
export const SEHAR = { email: "sehar@reloadux.com", state: "playwright/.auth/sehar.json" };
/** A viewer for saved chats, with a question budget of their own. */
export const ALI = { email: "ali@reloadux.com", state: "playwright/.auth/ali.json" };

const SIGN_IN_ATTEMPTS = 3;
const RELAY_READY_TIMEOUT_MS = 10_000;
const POPUP_STEP_TIMEOUT_MS = 5_000;
const SESSION_TIMEOUT_MS = 15_000;

/**
 * Signs in through the real login page: the Google popup is served by the
 * Firebase Auth Emulator, so every server-side check runs for real.
 * Stays on a /login page the test is already on, so its ?next= is kept.
 */
export async function signInThroughPopup(page: Page, email: string) {
  if (!new URL(page.url(), "http://localhost").pathname.startsWith("/login")) await page.goto("/login");

  for (let attempt = 1; attempt <= SIGN_IN_ATTEMPTS; attempt++) {
    const popupPromise = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    const popup = await popupPromise;

    if ((await relayIframeLoads(page)) && (await signInInPopup(page, popup, email))) return;
    // Closing the popup makes Firebase give up on this attempt and re-enable the button.
    if (!popup.isClosed()) await popup.close();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled({ timeout: 20_000 });
  }
  throw new Error(`Sign-in never reached the server in ${SIGN_IN_ATTEMPTS} attempts`);
}

/**
 * Fills in the emulator's account form. Even with the relay loaded, a step can
 * stall or the result never reach the page, so this reports false (the caller
 * starts over) unless the page goes on to ask the server for a session.
 */
async function signInInPopup(page: Page, popup: Page, email: string): Promise<boolean> {
  const step = { timeout: POPUP_STEP_TIMEOUT_MS };
  try {
    // The emulator's own page doesn't link labels to inputs, so use its element ids.
    await popup.locator("#add-account-button").click(step);
    await popup.locator("#email-input").fill(email, step);
    await popup.locator("#display-name-input").fill(email.split("@")[0] ?? email, step);
    const session = page
      .waitForResponse((response) => new URL(response.url()).pathname === "/api/auth/session", { timeout: SESSION_TIMEOUT_MS })
      .then(() => true, () => false);
    await popup.locator("#sign-in").click(step);
    return await session;
  } catch {
    // A stalled step: this attempt is lost, and the caller retries.
    return false;
  }
}

/**
 * The popup reports back through a hidden emulator iframe that Firebase adds to
 * this page in the same click that opens the popup. When the popup wins that race
 * the iframe can stay stuck loading, and the sign-in result is lost, so check it
 * has loaded before signing in, and start over if it hasn't.
 */
async function relayIframeLoads(page: Page): Promise<boolean> {
  const loaded = async () => {
    const relay = page.frames().find((frame) => frame.url().includes("/emulator/auth/iframe"));
    return relay ? relay.evaluate(() => document.readyState === "complete").catch(() => false) : false;
  };
  try {
    await expect.poll(loaded, { timeout: RELAY_READY_TIMEOUT_MS }).toBe(true);
    return true;
  } catch {
    return false;
  }
}

export async function expectSignedIn(page: Page) {
  // The first visit compiles /projects in the dev server, which can take a while on a cold cache.
  await expect(page).toHaveURL(/\/projects/, { timeout: 50_000 });
  await expect(accountMenu(page)).toBeVisible();
}

/** Sign-out lives in the avatar menu in the header. */
export async function signOut(page: Page) {
  await accountMenu(page).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
}

function accountMenu(page: Page) {
  return page.getByRole("button", { name: /^Account menu for / });
}
