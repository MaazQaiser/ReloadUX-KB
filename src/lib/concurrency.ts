/**
 * Runs `work` over every item with at most `limit` running at once, and
 * returns the results in input order. A rejection rejects the whole run,
 * so callers that must keep going catch inside `work`.
 */
export async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, work: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      // Safe: index < items.length was checked on the line above, and nothing shrinks the array.
      results[index] = await work(items[index] as T, index);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}
