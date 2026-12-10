/**
 * Runs work that reports events through `emit` and yields each event as it
 * arrives, ending when the work does (and throwing if it threw). If the reader
 * stops early, the work still runs to the end: an import shouldn't be left
 * half done because a browser tab closed.
 */
export async function* eventsOf<T>(work: (emit: (event: T) => void) => Promise<void>): AsyncGenerator<T> {
  const queue: T[] = [];
  let wake: (() => void) | undefined;
  let finished = false;
  let failure: { error: unknown } | undefined;

  const notify = () => {
    wake?.();
    wake = undefined;
  };
  const running = work((event) => {
    queue.push(event);
    notify();
  })
    .catch((error: unknown) => {
      failure = { error };
    })
    .finally(() => {
      finished = true;
      notify();
    });

  for (;;) {
    while (queue.length > 0) yield queue.shift() as T;
    if (finished) break;
    await new Promise<void>((resolve) => {
      wake = resolve;
    });
  }
  await running;
  if (failure) throw failure.error;
}
