import { describe, expect, it } from "vitest";
import { revealedPrefix, splitWords, wordsAt } from "./use-revealed-text";

describe("splitWords", () => {
  it("keeps every character, so the words join back into the text", () => {
    const text = "**1 project**: Calmly Care.\n\n- Sara Malik led it.";
    expect(splitWords(text).join("")).toBe(text);
    expect(splitWords("")).toEqual([]);
  });
});

describe("revealedPrefix", () => {
  const words = splitWords("**Who to ask.** Sara Malik led the design.");

  it("closes a bold phrase that is only half shown", () => {
    expect(revealedPrefix(words, 2)).toBe("**Who to**");
  });

  it("leaves balanced text alone", () => {
    expect(revealedPrefix(words, 3)).toBe("**Who to ask.**");
    expect(revealedPrefix(words, words.length)).toBe("**Who to ask.** Sara Malik led the design.");
  });
});

describe("wordsAt", () => {
  it("shows the first word at once and about 30 words a second after", () => {
    expect(wordsAt(40, 0)).toBe(1);
    expect(wordsAt(40, 330)).toBe(11);
  });

  it("finishes a long answer within two seconds", () => {
    expect(wordsAt(200, 1000)).toBe(101);
    expect(wordsAt(200, 2000)).toBe(200);
  });

  it("never shows more words than there are", () => {
    expect(wordsAt(3, 10_000)).toBe(3);
  });
});
