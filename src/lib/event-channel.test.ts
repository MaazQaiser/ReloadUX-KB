import { describe, expect, it } from "vitest";
import { eventsOf } from "./event-channel";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

async function collect<T>(source: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of source) out.push(item);
  return out;
}

describe("eventsOf", () => {
  it("yields events in order as the work emits them, across awaits", async () => {
    const events = eventsOf<number>(async (emit) => {
      emit(1);
      emit(2);
      await tick();
      emit(3);
    });
    expect(await collect(events)).toEqual([1, 2, 3]);
  });

  it("ends when work that emits nothing finishes", async () => {
    expect(await collect(eventsOf<number>(async () => tick().then(() => undefined)))).toEqual([]);
  });

  it("yields what was emitted, then throws the work's error", async () => {
    const seen: number[] = [];
    const run = async () => {
      for await (const event of eventsOf<number>(async (emit) => {
        emit(1);
        await tick();
        throw new Error("boom");
      }))
        seen.push(event);
    };
    await expect(run()).rejects.toThrow("boom");
    expect(seen).toEqual([1]);
  });

  it("lets the work finish when the reader stops early", async () => {
    let finished = false;
    for await (const event of eventsOf<number>(async (emit) => {
      emit(1);
      await tick();
      emit(2);
      finished = true;
    })) {
      expect(event).toBe(1);
      break;
    }
    await tick();
    await tick();
    expect(finished).toBe(true);
  });
});
