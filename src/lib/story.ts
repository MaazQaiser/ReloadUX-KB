/**
 * How a project's story reads on screen: a metric's number set like a number,
 * and a testimonial split into the words and who said them.
 */

/** A leading hyphen becomes a real minus sign (U+2212), which lines up with "+" and reads as a number, not a dash. */
export function metricValue(value: string): string {
  return value.trim().replace(/^-(?=\s*\d)/, "−");
}

const QUOTE_MARKS = /^["“”']+|["“”']+$/g;
const MAX_ATTRIBUTION = 100;

/**
 * "Quote — Name, Role" → the quote and who said it. Only a spaced em or en
 * dash before a short attribution counts, so a dash inside the quote is left
 * alone; anything else is all quote.
 */
export function splitTestimonial(text: string): { quote: string; by?: string } {
  const trimmed = text.trim();
  const match = /^([\s\S]*\S)\s+[—–]\s+([^—–]+)$/.exec(trimmed);
  const by = match?.[2]?.trim();
  if (!match?.[1] || !by || by.length > MAX_ATTRIBUTION || /[.!?]$/.test(by)) return { quote: trimmed.replace(QUOTE_MARKS, "") };
  return { quote: match[1].replace(QUOTE_MARKS, ""), by };
}
