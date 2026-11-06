import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts secrets stored in the database (OAuth tokens), so a leaked backup
 * or a pgAdmin screen doesn't leak working credentials. AES-256-GCM also
 * detects tampering: a changed byte fails to decrypt instead of returning junk.
 */

const ALGORITHM = "aes-256-gcm";
// Bumped if the format ever changes, so old values can still be read.
const VERSION = "v1";
const IV_BYTES = 12;
// Pinned on decrypt too: Node otherwise accepts a truncated tag, which is easier to forge.
const TAG_BYTES = 16;

export class SecretBoxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SecretBoxError";
  }
}

function assertKey(key: Buffer): void {
  if (key.length !== 32) throw new SecretBoxError("The encryption key must be 32 bytes");
}

/** Returns `v1.<iv>.<tag>.<ciphertext>`, each part base64url. */
export function encryptSecret(plaintext: string, key: Buffer): string {
  assertKey(key);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url"));
  return [VERSION, ...parts].join(".");
}

export function decryptSecret(sealed: string, key: Buffer): string {
  assertKey(key);
  const [version, iv, tag, ciphertext, ...rest] = sealed.split(".");
  if (version !== VERSION || !iv || !tag || ciphertext === undefined || rest.length > 0) {
    throw new SecretBoxError("Not an encrypted secret");
  }
  try {
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, "base64url"), { authTagLength: TAG_BYTES });
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    // Node's message adds nothing useful; the cause is a wrong key or a changed value.
    throw new SecretBoxError("Could not decrypt: wrong key or tampered value");
  }
}
