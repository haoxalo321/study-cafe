import { FileStorageDriver, type FileStoragePort } from '../../common/ports/file-storage.port.js';
import type { Env } from '../../config/env.js';
import { DisabledFileStorage, LocalFileStorage } from './local-file-storages.js';
import { S3FileStorage } from './s3-file-storage.js';

type StorageEnv = Pick<
  Env,
  | 'FILE_STORAGE_DRIVER'
  | 'S3_ENDPOINT'
  | 'S3_REGION'
  | 'S3_BUCKET'
  | 'S3_ACCESS_KEY_ID'
  | 'S3_SECRET_ACCESS_KEY'
>;

const LOCAL_DIR = '.storage';

const FILE_STORAGE_FACTORIES: Record<FileStorageDriver, (env: StorageEnv) => FileStoragePort> = {
  [FileStorageDriver.DISABLED]: () => new DisabledFileStorage(),
  [FileStorageDriver.LOCAL]: () => new LocalFileStorage(LOCAL_DIR),
  [FileStorageDriver.S3]: (env) =>
    new S3FileStorage({
      // `env.ts` đã bắt buộc có đủ nhóm này khi chọn `s3`.
      endpoint: env.S3_ENDPOINT ?? '',
      bucket: env.S3_BUCKET ?? '',
      accessKeyId: env.S3_ACCESS_KEY_ID ?? '',
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? '',
      region: env.S3_REGION,
    }),
};

export const createFileStorage = (env: StorageEnv): FileStoragePort =>
  FILE_STORAGE_FACTORIES[env.FILE_STORAGE_DRIVER](env);
