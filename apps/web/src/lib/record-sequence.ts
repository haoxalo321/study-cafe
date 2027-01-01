'use client';

import { parseJson, StorageArea, useStoredString, writeStored } from './browser-storage';

/**
 * Thứ tự bản ghi của danh sách người dùng vừa mở (đúng bộ lọc / sắp xếp / trang đang xem) — để trang chi tiết có
 * "bản ghi trước / sau" mà không phải quay lại danh sách (mẫu Jira: J/K chỉ chạy khi mở từ danh sách).
 * Lưu theo tab (sessionStorage): mỗi tab một ngữ cảnh danh sách.
 */
const KEY = 'cafe.record-sequence';

interface StoredSequence {
  hrefs: string[];
}

export interface RecordPosition {
  index: number;
  total: number;
  prev?: string;
  next?: string;
}

export function rememberSequence(hrefs: string[]): void {
  if (hrefs.length > 1)
    writeStored(StorageArea.SESSION, KEY, JSON.stringify({ hrefs } satisfies StoredSequence));
}

/** Vị trí của `pathname` trong danh sách vừa mở; không thuộc danh sách nào → null. */
export function useRecordPosition(pathname: string): RecordPosition | null {
  const stored = parseJson<StoredSequence>(useStoredString(StorageArea.SESSION, KEY));
  const hrefs = stored?.hrefs ?? [];
  const index = hrefs.indexOf(pathname);
  if (index < 0) return null;
  return { index, total: hrefs.length, prev: hrefs[index - 1], next: hrefs[index + 1] };
}
