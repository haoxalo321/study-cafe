'use client';

import { useSyncExternalStore } from 'react';

/**
 * Đọc/ghi Web Storage cho tiện ích giao diện (thứ tự danh sách vừa mở, bản ghi xem gần đây).
 * Chỉ lưu dữ liệu người dùng vốn đã thấy trên màn hình; không lưu token/thông tin nhạy cảm.
 * Lỗi storage (trình duyệt chặn, đầy) bị bỏ qua — tiện ích chỉ tắt đi, không làm hỏng trang.
 */
export const StorageArea = { LOCAL: 'local', SESSION: 'session' } as const;
export type StorageArea = (typeof StorageArea)[keyof typeof StorageArea];

/** Sự kiện báo thay đổi trong cùng tab (sự kiện `storage` của trình duyệt chỉ bắn sang tab khác). */
const CHANGE_EVENT = 'cafe:storage';

function storageOf(area: StorageArea): Storage | null {
  try {
    return area === StorageArea.LOCAL ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readStored(area: StorageArea, key: string): string | null {
  try {
    return storageOf(area)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStored(area: StorageArea, key: string, value: string | null): void {
  try {
    const storage = storageOf(area);
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Bỏ qua: xem chú thích đầu file.
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Giá trị chuỗi trong storage, cập nhật khi đổi. Lúc dựng ở server/hydrate trả null (không lệch hydration). */
export function useStoredString(area: StorageArea, key: string | null): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (key ? readStored(area, key) : null),
    () => null,
  );
}

export function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
