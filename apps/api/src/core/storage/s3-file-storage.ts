import { Readable } from 'node:stream';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Logger } from '@nestjs/common';
import { StoredFileNotFoundError } from '../../common/errors/file.errors.js';
import { mimeOfKey } from '../../common/files/file-signature.js';
import { assertStorageKey, newStorageKey } from '../../common/files/storage-key.js';
import type { FileStoragePort } from '../../common/ports/file-storage.port.js';

export interface S3StorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Kho không trả lời sau chừng này thì báo lỗi, không giữ request treo. */
const CONNECT_TIMEOUT_MS = 5_000;
const REQUEST_TIMEOUT_MS = 20_000;

export class S3FileStorage implements FileStoragePort {
  private readonly logger = new Logger(S3FileStorage.name);
  private readonly bucket: string;
  private readonly client: S3Client;

  constructor({ endpoint, region, bucket, accessKeyId, secretAccessKey }: S3StorageConfig) {
    this.bucket = bucket;
    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      // Địa chỉ dạng `<endpoint>/<bucket>/<khóa>`: chạy với R2, MinIO, Supabase Storage.
      forcePathStyle: true,
      // Kho tương thích S3 không phải nơi nào cũng hiểu cách kiểm tổng mới của AWS.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      requestHandler: { connectionTimeout: CONNECT_TIMEOUT_MS, requestTimeout: REQUEST_TIMEOUT_MS },
    });
  }

  async put(folder: string, extension: string, content: Buffer): Promise<string> {
    const key = newStorageKey(folder, extension);
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: content, ContentType: mimeOfKey(key) }),
    );
    return key;
  }

  async read(key: string): Promise<Readable> {
    assertStorageKey(key);
    try {
      const { Body } = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!(Body instanceof Readable)) throw new Error(`Kho trả nội dung không đọc được cho ${key}`);
      return Body;
    } catch (error) {
      if (error instanceof NoSuchKey) throw new StoredFileNotFoundError();
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      assertStorageKey(key);
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (error) {
      this.logger.warn(`Không xóa được tệp ${key}: ${String(error)}`);
    }
  }
}
