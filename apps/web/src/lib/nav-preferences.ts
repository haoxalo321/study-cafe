'use client';

import { parseJson, StorageArea, useStoredString, writeStored } from './browser-storage';

/**
 * Menu theo ý từng người: mục đã ghim và nhóm đang mở / gập. Lưu trên trình duyệt theo id người dùng, nên đổi thiết bị thì
 * chọn lại. Chỉ có đường dẫn trang và tên nhóm, không có dữ liệu nghiệp vụ.
 */
const KEY_PREFIX = 'cafe.nav.';

interface NavPreferences {
  /** `href` của các mục đã ghim, theo thứ tự ghim. */
  pinned: string[];
  /** Nhóm người dùng đã tự mở (true) hoặc gập (false); chưa đụng tới thì theo mặc định của menu. */
  open: Record<string, boolean>;
}

function parse(raw: string | null): NavPreferences {
  const stored = parseJson<Partial<NavPreferences>>(raw);
  return {
    pinned: Array.isArray(stored?.pinned) ? stored.pinned.filter((href) => typeof href === 'string') : [],
    open: stored?.open && typeof stored.open === 'object' ? stored.open : {},
  };
}

export function useNavPreferences(userId: string) {
  const key = `${KEY_PREFIX}${userId}`;
  const { pinned, open } = parse(useStoredString(StorageArea.LOCAL, key));
  const save = (next: Partial<NavPreferences>) =>
    writeStored(StorageArea.LOCAL, key, JSON.stringify({ pinned, open, ...next }));
  return {
    pinned,
    open,
    togglePin: (href: string) =>
      save({ pinned: pinned.includes(href) ? pinned.filter((p) => p !== href) : [...pinned, href] }),
    setOpen: (title: string, value: boolean) => save({ open: { ...open, [title]: value } }),
  };
}
