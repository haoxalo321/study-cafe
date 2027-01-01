'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const noChange = () => () => {};

/** Phần kết quả mà nơi dùng chung cần. */
export type SharedQuery<T> = Pick<UseQueryResult<T>, 'data' | 'error' | 'isLoading' | 'refetch'>;

/**
 * Dữ liệu mà khung ứng dụng (menu, đầu trang) và thân trang cùng đọc. React gắn thân trang sau khung: lúc đó câu trả lời
 * có thể đã về cho menu, dựng ngay sẽ lệch HTML của máy chủ (lỗi React #418). Lượt dựng đầu luôn coi như đang tải.
 */
export function useHydrationSafeQuery<T>(query: UseQueryResult<T>): SharedQuery<T> {
  const hydrated = useSyncExternalStore(
    noChange,
    () => true,
    () => false,
  );
  const { refetch } = query;
  if (!hydrated) return { data: undefined, error: null, isLoading: true, refetch };
  return { data: query.data, error: query.error, isLoading: query.isLoading, refetch };
}
