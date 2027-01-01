'use client';

import { useEffect, useState } from 'react';

/** Độ trễ gõ phím trước khi tìm / gọi API (ô tìm kiếm, tìm nhanh). */
export const DEBOUNCE_MS = 300;

/** Giá trị chỉ cập nhật sau khi `value` đứng yên một khoảng, mặc định `DEBOUNCE_MS`. */
export function useDebounced<T>(value: T, delay = DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
