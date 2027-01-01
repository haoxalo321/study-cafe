import { createReadStream } from 'node:fs';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type { Readable } from 'node:stream';
import { Logger } from '@nestjs/common';
import { StoredFileNotFoundError } from '../../common/errors/file.errors.js';
import { assertStorageKey, newStorageKey } from '../../common/files/storage-key.js';
import type { FileStoragePort } from '../../common/ports/file-storage.port.js';

/** `FILE_STORAGE_DRIVER=disabled`. */
export class DisabledFileStorage implements FileStoragePort {
  put(): Promise<string> {
    return Promise.reject(new Error('FILE_STORAGE_DRIVER=disabled'));
  }
  read(): Promise<Readable> {
    return Promise.reject(new StoredFileNotFoundError());
  }
  delete(): Promise<void> {
    return Promise.resolve();
  }
}

/** `FILE_STORAGE_DRIVER=local`, chỉ ở máy dev. */
export class LocalFileStorage implements FileStoragePort {
  private readonly logger = new Logger(LocalFileStorage.name);

  constructor(private readonly root: string) {}

  async put(folder: string, extension: string, content: Buffer): Promise<string> {
    const key = newStorageKey(folder, extension);
    const path = this.pathOf(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, { flag: 'wx' });
    return key;
  }

  /** Kiểm tệp còn trước khi mở: lỗi của luồng đọc chỉ xảy ra sau khi đã trả header. */
  async read(key: string): Promise<Readable> {
    const path = this.pathOf(key);
    try {
      await access(path);
    } catch {
      throw new StoredFileNotFoundError();
    }
    return createReadStream(path);
  }

  async delete(key: string): Promise<void> {
    try {
      await rm(this.pathOf(key), { force: true });
    } catch (error) {
      this.logger.warn(`Không xóa được tệp ${key}: ${String(error)}`);
    }
  }

  private pathOf(key: string): string {
    assertStorageKey(key);
    return resolve(this.root, key);
  }
}
