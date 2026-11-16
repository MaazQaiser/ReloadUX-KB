/**
 * Voice dictation's words and text joining, kept apart from the browser's
 * speech API so they can be tested. What you'd already typed stays first;
 * what you say follows it, and the words still being heard (interim) are
 * replaced as the browser settles on them.
 */

/** The box's text while dictating: what was typed before, then the settled words, then the ones still being heard. */
export function withTranscript(base: string, final: string, interim: string): string {
  const spoken = [final.trim(), interim.trim()].filter(Boolean).join(" ");
  if (!spoken) return base;
  const before = base.replace(/\s+$/, "");
  return before ? `${before} ${spoken}` : spoken;
}

/**
 * The box's text split into the words already settled and the ones still being
 * heard at its end, so the box can show the second kind as they're written.
 */
export function splitHeard(text: string, heard: string): { settled: string; hearing: string } {
  const hearing = heard.trim();
  if (!hearing || !text.endsWith(hearing)) return { settled: text, hearing: "" };
  return { settled: text.slice(0, text.length - hearing.length), hearing };
}

/** Plain-words messages for the browser's speech errors (Pulse: honest states). Null for a stop the person asked for. */
export function dictationError(code: string): string | null {
  switch (code) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it from the address bar to use voice.";
    case "no-speech":
      return "I didn't hear anything. Try again a little closer to the mic.";
    case "audio-capture":
      return "No microphone found.";
    default:
      // "network", "language-not-supported" and anything new: the browser can't do it here.
      return "Voice isn't available in this browser. Try Chrome, Edge or Safari.";
  }
}

/** The recognition language: the person's English variant, else US English. */
export function dictationLanguage(browserLanguage: string | undefined): string {
  return browserLanguage && /^en(-|$)/i.test(browserLanguage) ? browserLanguage : "en-US";
}
