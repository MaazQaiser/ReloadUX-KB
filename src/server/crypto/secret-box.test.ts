import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, SecretBoxError } from "./secret-box";

const key = randomBytes(32);

describe("secret box", () => {
  it("round-trips a secret", () => {
    const sealed = encryptSecret("secret_abc123", key);
    expect(sealed).not.toContain("secret_abc123");
    expect(decryptSecret(sealed, key)).toBe("secret_abc123");
  });

  it("uses a fresh IV each time, so equal secrets don't look equal", () => {
    expect(encryptSecret("same", key)).not.toBe(encryptSecret("same", key));
  });

  it("refuses a wrong key", () => {
    const sealed = encryptSecret("secret", key);
    expect(() => decryptSecret(sealed, randomBytes(32))).toThrow(SecretBoxError);
  });

  it("refuses a tampered value", () => {
    const parts = encryptSecret("secret", key).split(".");
    const ciphertext = Buffer.from(parts[3] ?? "", "base64url");
    ciphertext.writeUInt8(ciphertext.readUInt8(0) ^ 1, 0);
    parts[3] = ciphertext.toString("base64url");
    expect(() => decryptSecret(parts.join("."), key)).toThrow(SecretBoxError);
  });

  it("refuses a truncated auth tag", () => {
    const parts = encryptSecret("secret", key).split(".");
    parts[2] = Buffer.from(parts[2] ?? "", "base64url").subarray(0, 4).toString("base64url");
    expect(() => decryptSecret(parts.join("."), key)).toThrow(SecretBoxError);
  });

  it("refuses values that aren't in the sealed format", () => {
    expect(() => decryptSecret("plain-token", key)).toThrow(SecretBoxError);
    expect(() => decryptSecret("v2.a.b.c", key)).toThrow(SecretBoxError);
  });

  it("refuses a key of the wrong length", () => {
    expect(() => encryptSecret("secret", randomBytes(16))).toThrow(SecretBoxError);
  });
});
