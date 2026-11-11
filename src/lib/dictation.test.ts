import { describe, expect, it } from "vitest";
import { dictationError, dictationLanguage, withTranscript } from "./dictation";

describe("withTranscript", () => {
  it("puts what was said after what was typed, with one space", () => {
    expect(withTranscript("", "have we built", "")).toBe("have we built");
    expect(withTranscript("Show me ", "onboarding screens", "")).toBe("Show me onboarding screens");
    expect(withTranscript("Show me", "onboarding", "screens")).toBe("Show me onboarding screens");
  });

  it("replaces the words still being heard as they settle, and leaves the text alone when nothing was said", () => {
    expect(withTranscript("", "", "have we")).toBe("have we");
    expect(withTranscript("", "have we built a", "")).toBe("have we built a");
    expect(withTranscript("Typed already", "", "  ")).toBe("Typed already");
  });
});

describe("dictationError", () => {
  it("says what went wrong in plain words, and nothing for a stop the person asked for", () => {
    expect(dictationError("aborted")).toBeNull();
    expect(dictationError("not-allowed")).toMatch(/^Microphone access is blocked/);
    expect(dictationError("service-not-allowed")).toMatch(/^Microphone access is blocked/);
    expect(dictationError("no-speech")).toMatch(/^I didn't hear anything/);
    expect(dictationError("audio-capture")).toBe("No microphone found.");
    expect(dictationError("network")).toMatch(/^Voice isn't available in this browser/);
    expect(dictationError("something-new")).toMatch(/^Voice isn't available in this browser/);
  });
});

describe("dictationLanguage", () => {
  it("keeps the person's English variant, else US English", () => {
    expect(dictationLanguage("en-GB")).toBe("en-GB");
    expect(dictationLanguage("en")).toBe("en");
    expect(dictationLanguage("ur-PK")).toBe("en-US");
    expect(dictationLanguage(undefined)).toBe("en-US");
  });
});
