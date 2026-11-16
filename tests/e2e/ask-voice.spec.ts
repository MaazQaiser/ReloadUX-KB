import { expect, test, type Page } from "@playwright/test";
import { VIEWER } from "./helpers";

test.use({ storageState: VIEWER.state });

/**
 * A stand-in for the browser's speech recognition (both its names), so dictation can be tested
 * without a microphone. The test drives it through window.__speech: say()
 * sends words (interim or final), fail() sends an error, and stopping ends it.
 * The voice wave's microphone is a silent stand-in too ("live"), or refused
 * ("blocked"); window.__micReleased says whether the wave let go of it.
 */
async function fakeSpeech(page: Page, mic: "live" | "blocked" = "live") {
  await page.addInitScript((micState) => {
    Object.assign(window, { __micReleased: false });
    navigator.mediaDevices.getUserMedia = async () => {
      if (micState === "blocked") throw new DOMException("Permission denied", "NotAllowedError");
      const stream = new AudioContext().createMediaStreamDestination().stream;
      for (const track of stream.getTracks()) {
        const stop = track.stop.bind(track);
        track.stop = () => {
          Object.assign(window, { __micReleased: true });
          stop();
        };
      }
      return stream;
    };
    type Result = { isFinal: boolean; length: number; 0: { transcript: string } };
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((event: { results: Result[] }) => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      private results: Result[] = [];
      start() {
        Object.assign(window, { __speech: this });
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
      say(words: string, isFinal: boolean) {
        this.results = [...this.results.filter((result) => result.isFinal), { isFinal, length: 1, 0: { transcript: words } }];
        this.onresult?.({ results: this.results });
      }
      fail(error: string) {
        this.onerror?.({ error });
        this.onend?.();
      }
    }
    // Both names: current Chromium ships the unprefixed one, which the app prefers.
    Object.assign(window, { SpeechRecognition: FakeRecognition, webkitSpeechRecognition: FakeRecognition });
  }, mic);
}

const wave = (page: Page) => page.locator("[data-voice-wave]");
const micReleased = (page: Page) => page.evaluate(() => (window as unknown as { __micReleased: boolean }).__micReleased);

const box = (page: Page) => page.getByLabel("Ask about past projects");
const speak = (page: Page, words: string, isFinal: boolean) =>
  page.evaluate(([text, final]) => (window as unknown as { __speech: { say: (w: string, f: boolean) => void } }).__speech.say(text as string, final as boolean), [words, isFinal] as const);

test("dictation shows a live wave, writes the words in as you speak, stops on Esc, and never sends by itself", async ({ page }) => {
  await fakeSpeech(page);
  await page.goto("/");
  const mic = page.getByRole("button", { name: "Start voice input" });
  await expect(mic).toBeVisible();

  await mic.click();
  const stop = page.getByRole("button", { name: "Stop voice input" });
  await expect(stop).toHaveAttribute("aria-pressed", "true");
  // Said under the box, and to screen readers.
  await expect(page.locator("#ask-question-hint")).toContainText("Listening · Esc or the mic to stop");
  await expect(page.getByRole("status").filter({ hasText: "Listening. Esc or the mic to stop." })).toHaveCount(1);
  // The wave follows the microphone's loudness once it has it.
  await expect(wave(page)).toHaveAttribute("data-voice-wave", "live");

  // Words in progress show live, in violet while still being heard, then settle; nothing is sent.
  await speak(page, "have we built", false);
  await expect(box(page)).toHaveValue("have we built");
  await expect(page.locator("[data-dictated] [data-hearing]")).toHaveText("have we built");
  await speak(page, "have we built a healthcare chatbot", true);
  await expect(box(page)).toHaveValue("have we built a healthcare chatbot");
  await expect(page.locator("[data-dictated] [data-hearing]")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Start voice input" })).toHaveAttribute("aria-pressed", "false");
  await expect(box(page)).toHaveValue("have we built a healthcare chatbot");
  // The wave and the drawn words go; the microphone is let go of.
  await expect(wave(page)).toHaveCount(0);
  await expect(page.locator("[data-dictated]")).toHaveCount(0);
  await expect.poll(() => micReleased(page)).toBe(true);
});

test("says plainly when the microphone is blocked", async ({ page }) => {
  await fakeSpeech(page, "blocked");
  await page.goto("/");
  await page.getByRole("button", { name: "Start voice input" }).click();
  // No loudness to follow: the wave idles until dictation reports the block.
  await expect(wave(page)).toHaveAttribute("data-voice-wave", "idle");
  await page.evaluate(() => (window as unknown as { __speech: { fail: (code: string) => void } }).__speech.fail("not-allowed"));
  // The ask box's own alert (Next.js keeps a route announcer with the same role).
  await expect(page.locator("form").getByRole("alert")).toContainText("Microphone access is blocked. Allow it from the address bar to use voice.");
});

test("shows no mic where the browser can't dictate", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { webkitSpeechRecognition: undefined, SpeechRecognition: undefined });
  });
  await page.goto("/");
  await expect(box(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start voice input" })).toHaveCount(0);
});
