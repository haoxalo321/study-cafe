'use client';

import { useEffect } from 'react';

/** Quá thời gian này thôi giữ vị trí — nội dung đã tải xong hoặc có sự cố khác. */
const HOLD_MS = 5_000;
const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Mở trang với `#id` mà nội dung tải sau (trình duyệt không tự cuộn tới được). Khối phía trên tải xong sẽ đẩy đích
 * xuống → giữ đích trong tầm nhìn mỗi khi trang đổi chiều cao, tới khi người dùng tự thao tác hoặc hết `HOLD_MS`.
 */
export function useScrollToHash(anchors: readonly string[], ready: boolean) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!ready || !anchors.includes(id)) return;
    const observer = new ResizeObserver(() => document.getElementById(id)?.scrollIntoView());
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      for (const type of USER_INPUT) window.removeEventListener(type, stop);
    };
    const timer = setTimeout(stop, HOLD_MS);
    for (const type of USER_INPUT) window.addEventListener(type, stop, { passive: true });
    observer.observe(document.body);
    return stop;
  }, [anchors, ready]);
}
