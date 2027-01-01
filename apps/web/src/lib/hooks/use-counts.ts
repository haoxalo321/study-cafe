'use client';

import { keepPreviousData, type QueryKey, useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { Page } from '@/lib/api/api-error';

/** 1 ô đếm: query key (dùng đúng key của danh sách để chia sẻ cache + làm mới chung) + hàm gọi API danh sách. */
export interface CountQuery {
  queryKey: QueryKey;
  queryFn: () => Promise<Page<unknown>>;
}

/** Số đếm để hiển thị bằng `CountValue`: `undefined` = đang tải, `null` = không lấy được. */
export type Count = number | null | undefined;

/** Số bản ghi của 1 query danh sách. */
export function countOf({
  data,
  isError,
}: {
  data: { meta: { total: number } } | undefined;
  isError: boolean;
}): Count {
  return data?.meta.total ?? (isError ? null : undefined);
}

/**
 * Mọi số ở đầu trang danh sách trong 1 lượt gọi `<danh sách>/counts`. Trả hàm lấy từng số, vd
 * `count((c) => c.by.OPEN)`. Đổi bộ lọc → giữ số cũ tới khi có số mới.
 */
export function useListCounts<C>(query: {
  queryKey: QueryKey;
  queryFn: () => Promise<C>;
}): (pick: (counts: C) => number) => Count {
  const { data, isError } = useQuery({ ...query, placeholderData: keepPreviousData });
  return (pick) => (data ? pick(data) : isError ? null : undefined);
}

/**
 * Đếm song song nhiều bộ lọc (lấy `meta.total`, pageSize 1) — cho các ô số ở trang chủ.
 * Các số hiện cùng lúc khi đã đủ (không nhảy ra từng số); đổi bộ lọc → giữ số cũ tới khi có đủ số mới.
 */
export function useCounts(queries: readonly CountQuery[]): Count[] {
  const counts = useQueries({ queries: [...queries] }).map(countOf);
  const [shown, setShown] = useState<Count[]>([]);
  const ready = counts.every((c) => c !== undefined);
  // Cập nhật state ngay trong render khi giá trị đổi (như `useRetainedValue`) — không cần effect.
  if (ready && (shown.length !== counts.length || counts.some((c, i) => c !== shown[i]))) setShown(counts);
  if (ready) return counts;
  return shown.length === counts.length ? shown : counts.map(() => undefined);
}
