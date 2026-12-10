import { describe, expect, it, vi } from "vitest";
import { MAX_UPLOAD_REQUEST_BYTES } from "@/lib/image-type";

vi.mock("server-only", () => ({}));
vi.mock("@/server/auth", () => ({ requireApiRole: vi.fn(async () => ({ ok: true, value: { id: "editor-1" } })) }));
vi.mock("@/server/cache/invalidate", () => ({ libraryChanged: vi.fn() }));
const services = vi.hoisted(() => ({ uploadVisuals: vi.fn(async () => ({ ok: true, value: [] })) }));
vi.mock("@/server/services/visuals", () => services);

const { POST } = await import("./route");

function upload(contentLength: number) {
  return new Request("http://localhost:3001/api/visuals", {
    method: "POST",
    headers: { origin: "http://localhost:3001", host: "localhost:3001", "content-length": String(contentLength), "content-type": "multipart/form-data; boundary=x" },
    body: "--x--",
  });
}

describe("POST /api/visuals", () => {
  it("refuses a body over the platform's request limit before reading it", async () => {
    const response = await POST(upload(MAX_UPLOAD_REQUEST_BYTES + 1) as Parameters<typeof POST>[0]);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "too_large" });
    expect(services.uploadVisuals).not.toHaveBeenCalled();
  });
});
