import { ConsoleLogger } from '@nestjs/common';
import { ClsServiceManager } from 'nestjs-cls';
import { hideQueryData } from './hide-query-data.js';

/**
 * Logger của cả API. `json`: mỗi dòng 1 JSON (production); còn lại dạng chữ cho máy dev.
 * Mọi dòng ghi trong lúc xử lý request tự kèm `requestId` (CLS) — nơi ghi log không phải truyền.
 */
export class AppLogger extends ConsoleLogger {
  constructor(options: { json: boolean }) {
    super({ json: options.json, flattenParams: true });
  }

  protected override getJsonLogObject(
    ...args: Parameters<ConsoleLogger['getJsonLogObject']>
  ): ReturnType<ConsoleLogger['getJsonLogObject']> {
    const record = super.getJsonLogObject(...args);
    const requestId = currentRequestId();
    // Dòng tổng kết request ghi ngoài ngữ cảnh CLS nên tự mang `requestId`.
    return requestId && !('requestId' in record) ? { ...record, requestId } : record;
  }

  /** Mọi chuỗi của dòng JSON đi qua đây, kể cả trong đối tượng `Error`. Bản chữ (máy dev) giữ đủ để sửa lỗi. */
  protected override stringifyReplacer(key: string, value: unknown): unknown {
    const replaced = super.stringifyReplacer(key, value);
    return typeof replaced === 'string' ? hideQueryData(replaced) : replaced;
  }

  protected override formatContext(context: string): string {
    const requestId = currentRequestId();
    return super.formatContext(requestId ? `${context} ${requestId}` : context);
  }
}

/** Ngoài request (khởi động, việc nền) → undefined. */
function currentRequestId(): string | undefined {
  const cls = ClsServiceManager.getClsService();
  return cls.isActive() ? cls.getId() : undefined;
}
