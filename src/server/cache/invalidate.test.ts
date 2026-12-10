import { describe, expect, it, vi } from "vitest";
import { revalidateTag } from "next/cache";
import { libraryChanged } from "./invalidate";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

describe("libraryChanged", () => {
  it("expires each named tag at once, once each", () => {
    libraryChanged("projects", "people", "projects");

    expect(vi.mocked(revalidateTag).mock.calls).toEqual([
      ["library:projects", { expire: 0 }],
      ["library:people", { expire: 0 }],
    ]);
  });
});
