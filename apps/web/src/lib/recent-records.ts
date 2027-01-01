'use client';

import { parseJson, StorageArea, useStoredString, writeStored } from './browser-storage';

/**
 * Bản ghi xem gần đây (trang chi tiết) của từng người dùng — hiện trong ô tìm nhanh khi chưa gõ gì.
 * Lưu localStorage theo id người dùng; xóa khi đăng xuất (`clearRecentRecords`) vì máy ở quầy có thể dùng chung.
 */
const KEY_PREFIX = 'cafe.recent.';
const MAX_RECENT = 8;

export interface RecentRecord {
  href: string;
  name: string;
  /** Loại bản ghi / trang cha, vd "Tài khoản". */
  sub: string;
}

const keyOf = (userId: string) => `${KEY_PREFIX}${userId}`;

function readRecent(raw: string | null): RecentRecord[] {
  const list = parseJson<RecentRecord[]>(raw);
  return Array.isArray(list) ? list : [];
}

export function useRecentRecords(userId: string): RecentRecord[] {
  return readRecent(useStoredString(StorageArea.LOCAL, keyOf(userId)));
}

export function trackRecentRecord(userId: string, record: RecentRecord, current: RecentRecord[]): void {
  if (current[0]?.href === record.href && current[0]?.name === record.name) return;
  const next = [record, ...current.filter((r) => r.href !== record.href)].slice(0, MAX_RECENT);
  writeStored(StorageArea.LOCAL, keyOf(userId), JSON.stringify(next));
}

export function clearRecentRecords(userId: string): void {
  writeStored(StorageArea.LOCAL, keyOf(userId), null);
}
