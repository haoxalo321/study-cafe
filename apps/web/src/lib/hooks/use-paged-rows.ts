'use client';

import type { PageMeta } from '@cafe/shared';
import { useState } from 'react';
import { SECTION_PAGE_SIZE } from '@/lib/api/list-query';

/**
 * Phân trang cho danh sách API trả đủ một lần (số dòng có giới hạn tự nhiên). Danh sách tăng mãi theo
 * thời gian thì phân trang ở API. `resetKey` đổi (lọc, sắp xếp) → về trang 1. Đặt `<PaginationBar {...paging} />` ở chân thẻ.
 */
export function usePagedRows<T>(
  rows: readonly T[] | null | undefined,
  { pageSize = SECTION_PAGE_SIZE, resetKey = '' }: { pageSize?: number; resetKey?: string } = {},
) {
  const [state, setState] = useState({ page: 1, resetKey });
  const total = rows?.length ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const page = state.resetKey === resetKey ? Math.min(state.page, lastPage) : 1;
  const meta: PageMeta = { page, pageSize, total };
  return {
    rows: rows?.slice((page - 1) * pageSize, page * pageSize) ?? [],
    paging: { meta, onPageChange: (next: number) => setState({ page: next, resetKey }) },
  };
}
