import { describe, expect, it, vi } from "vitest";
import { MAX_IMAGE_BYTES } from "@/lib/image-type";
import { uploadOneByOne, type SendResult } from "./upload-batch";

const file = (name: string, size: number) => ({ name, size });

describe("uploadOneByOne", () => {
  it("sends each file on its own and collects the outcomes in order", async () => {
    const send = vi.fn(async (picked: { name: string }): Promise<SendResult> => ({ outcomes: [{ name: picked.name, ok: true }] }));
    const result = await uploadOneByOne([file("a.png", 10), file("b.png", 20)], send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ outcomes: [{ name: "a.png", ok: true }, { name: "b.png", ok: true }] });
  });

  it("turns away a file over the limit without sending it", async () => {
    const send = vi.fn(async (picked: { name: string }): Promise<SendResult> => ({ outcomes: [{ name: picked.name, ok: true }] }));
    const result = await uploadOneByOne([file("huge.png", MAX_IMAGE_BYTES + 1), file("ok.png", 10)], send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(result.outcomes).toEqual([
      { name: "huge.png", ok: false, reason: "is over 4 MB" },
      { name: "ok.png", ok: true },
    ]);
  });

  it("stops at an error that would fail every file, keeping what was added", async () => {
    const send = vi
      .fn<(picked: { name: string }) => Promise<SendResult>>()
      .mockResolvedValueOnce({ outcomes: [{ name: "a.png", ok: true }] })
      .mockResolvedValueOnce({ error: "rate_limited" });
    const result = await uploadOneByOne([file("a.png", 10), file("b.png", 10), file("c.png", 10)], send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ outcomes: [{ name: "a.png", ok: true }], error: "rate_limited" });
  });
});
