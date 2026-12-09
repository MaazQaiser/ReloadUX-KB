import { GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it, vi } from "vitest";
import { S3ImageStore } from "./s3-store";

vi.mock("server-only", () => ({}));

const KEY = "projects/calmly-care/0b6f2c1e-8f3a-4c2b-9d1e-2a3b4c5d6e7f.png";

function rejectBadKeys(key: string) {
  if (!key.startsWith("projects/")) throw new Error("invalid storage key");
}

describe("S3ImageStore", () => {
  afterEach(() => vi.restoreAllMocks());

  it("puts and gets objects in its bucket", async () => {
    const send = vi.spyOn(S3Client.prototype, "send").mockImplementation(async (command: unknown) => {
      if (command instanceof GetObjectCommand) return { Body: { transformToByteArray: async () => new Uint8Array([1, 2]) } };
      return {};
    });
    const store = new S3ImageStore("uploads", rejectBadKeys);

    await store.put(KEY, new Uint8Array([1, 2]));
    expect(await store.get(KEY)).toEqual(new Uint8Array([1, 2]));
    const put = send.mock.calls[0]?.[0];
    expect(put).toBeInstanceOf(PutObjectCommand);
    expect((put as PutObjectCommand).input).toMatchObject({ Bucket: "uploads", Key: KEY });
  });

  it("returns null for a missing object but passes other failures on", async () => {
    const send = vi.spyOn(S3Client.prototype, "send");
    const store = new S3ImageStore("uploads", rejectBadKeys);

    send.mockRejectedValueOnce(new NoSuchKey({ message: "missing", $metadata: {} }));
    expect(await store.get(KEY)).toBeNull();

    send.mockRejectedValueOnce(new Error("network down"));
    await expect(store.get(KEY)).rejects.toThrow("network down");
  });

  it("refuses keys the server didn't make, before any request", async () => {
    const send = vi.spyOn(S3Client.prototype, "send");
    const store = new S3ImageStore("uploads", rejectBadKeys);

    await expect(store.put("../secrets.png", new Uint8Array())).rejects.toThrow("invalid storage key");
    expect(send).not.toHaveBeenCalled();
  });

  it("serves files through the auth-checked route", () => {
    expect(new S3ImageStore("uploads", rejectBadKeys).url(KEY)).toBe(`/api/files/${KEY}`);
  });
});
