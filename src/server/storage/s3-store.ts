import "server-only";
import { GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { ImageStore } from "./index";

/**
 * Images in a private Neon Object Storage bucket (S3 API). The client reads
 * the endpoint, region and keys from the AWS_* variables `neon deploy` pulls
 * in. Files are still served through the auth-checked /api/files route, so
 * the bucket never needs to be public and no presigned URL leaves the server.
 */
export class S3ImageStore implements ImageStore {
  // Neon only supports path-style addressing.
  private readonly client = new S3Client({ forcePathStyle: true });

  constructor(
    private readonly bucket: string,
    private readonly checkKey: (key: string) => void,
  ) {}

  async put(key: string, bytes: Uint8Array): Promise<void> {
    this.checkKey(key);
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: bytes }));
  }

  async get(key: string): Promise<Uint8Array | null> {
    this.checkKey(key);
    try {
      const object = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return object.Body ? await object.Body.transformToByteArray() : null;
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  url(key: string): string {
    return `/api/files/${key}`;
  }
}
