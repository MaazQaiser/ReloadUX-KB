/** One form for matching repeat questions (trim, collapse spaces, case-insensitive). */
export function normalizeQuestion(question: string): string {
  return question.trim().replace(/\s+/g, " ").toLowerCase();
}
