import { Global, Module } from '@nestjs/common';
import { FILE_STORAGE } from '../../common/ports/file-storage.port.js';
import { ENV, type Env } from '../../config/env.js';
import { createFileStorage } from './create-file-storage.js';

/** Cổng lưu tệp dùng chung, adapter theo `FILE_STORAGE_DRIVER` (ADR-012). */
@Global()
@Module({
  providers: [{ provide: FILE_STORAGE, inject: [ENV], useFactory: (env: Env) => createFileStorage(env) }],
  exports: [FILE_STORAGE],
})
export class StorageModule {}
