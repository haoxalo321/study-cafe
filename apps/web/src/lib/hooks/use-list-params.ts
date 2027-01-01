'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { PAGE_SIZE_DEFAULT } from '@cafe/shared';
import { useCallback, useMemo, useState } from 'react';

/** Tên query param cố định của danh sách; mọi key khác trên URL là bộ lọc (tên param = key filter). */
export const LIST_PARAM = { PAGE: 'page', PAGE_SIZE: 'pageSize', SEARCH: 'search', SORT: 'sort' } as const;
/** Giá trị boolean của bộ lọc trên URL (`?hasAlert=true`) — khớp `queryBoolean` của API. */
export const QUERY_BOOL = { TRUE: 'true', FALSE: 'false' } as const;

/** Số dòng mỗi trang người dùng chọn được (≤ PAGE_SIZE_MAX của API). */
export const PAGE_SIZE_OPTIONS: readonly number[] = [PAGE_SIZE_DEFAULT, 50, 100];

const FIRST_PAGE = 1;
const RESERVED_KEYS: readonly string[] = Object.values(LIST_PARAM);

/** Tham số chung của mọi API danh sách (kiểu `XListParams` của feature mở rộng thêm bộ lọc). */
export interface ListQueryParams {
  page: number;
  pageSize?: number;
  search: string;
  /** `<field>:<asc|desc>` (`formatSort`), field theo `XSortField` của `@cafe/shared`. */
  sort?: string;
}

/** Trạng thái sắp xếp truyền cho `SortableHead` (`{...sorting}`). */
export interface SortingState {
  sort: string | undefined;
  onSortChange: (sort: string | undefined) => void;
}

type QueryValue = string | number | boolean | null | undefined;

function parsePage(raw: string | null): number {
  const page = Number(raw);
  return Number.isInteger(page) && page > FIRST_PAGE ? page : FIRST_PAGE;
}

function parsePageSize(raw: string | null): number {
  const size = Number(raw);
  return PAGE_SIZE_OPTIONS.includes(size) ? size : PAGE_SIZE_DEFAULT;
}

/** Giá trị rỗng / mặc định (trang 1, cỡ trang mặc định) không ghi lên URL. */
function isEmpty(key: string, value: QueryValue): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (key === LIST_PARAM.PAGE && value === FIRST_PAGE) ||
    (key === LIST_PARAM.PAGE_SIZE && value === PAGE_SIZE_DEFAULT)
  );
}

/**
 * Tham số danh sách: trang + từ khóa + bộ lọc, **đồng bộ với query string**:
 * `?status=PENDING_FACULTY&page=2&pageSize=50&sort=student:asc&search=...` — quay lại / tải lại / gửi link vẫn giữ bộ lọc.
 * Đổi từ khóa/bộ lọc → về trang 1. Ghi bằng `history.replaceState` (Next tích hợp với `useSearchParams`):
 * không thêm mục lịch sử, không cuộn trang, không gọi lại server.
 * `initialFilters` là giá trị mặc định khi URL không có key đó. Giá trị đọc từ URL là chuỗi (bộ lọc hiện đều là enum/id).
 * Dùng `useSearchParams` → component phải nằm trong `<Suspense>` (các khu vực đã có qua `AreaLayout`).
 */
export function useListParams<F extends object>(
  initialFilters: F,
  /** Nhận giá trị trên URL hay không; giá trị gõ sai thì coi như không lọc. */
  accepts?: (key: string, value: string) => boolean,
) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [defaults] = useState(initialFilters);

  const page = parsePage(searchParams.get(LIST_PARAM.PAGE));
  const pageSize = parsePageSize(searchParams.get(LIST_PARAM.PAGE_SIZE));
  const search = searchParams.get(LIST_PARAM.SEARCH) ?? '';
  const sort = searchParams.get(LIST_PARAM.SORT) ?? undefined;
  const filters = useMemo(() => {
    const fromUrl: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (!RESERVED_KEYS.includes(key) && value !== '' && (accepts?.(key, value) ?? true))
        fromUrl[key] = value;
    });
    return { ...defaults, ...fromUrl } as F;
  }, [searchParams, defaults, accepts]);

  const update = useCallback(
    (changes: Record<string, QueryValue>) => {
      // Đọc URL hiện tại trong handler (không phụ thuộc render) để nhiều thay đổi liên tiếp không ghi đè nhau.
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(changes)) {
        if (isEmpty(key, value)) next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname],
  );

  const setPage = useCallback((value: number) => update({ [LIST_PARAM.PAGE]: value }), [update]);

  /** Đổi cỡ trang → về trang 1 (vị trí cũ không còn ý nghĩa). */
  const setPageSize = useCallback(
    (value: number) => update({ [LIST_PARAM.PAGE_SIZE]: value, [LIST_PARAM.PAGE]: undefined }),
    [update],
  );

  /** Đổi cột/hướng sắp xếp → về trang 1. */
  const setSort = useCallback(
    (value: string | undefined) => update({ [LIST_PARAM.SORT]: value, [LIST_PARAM.PAGE]: undefined }),
    [update],
  );
  const sorting = useMemo<SortingState>(() => ({ sort, onSortChange: setSort }), [sort, setSort]);

  const setSearch = useCallback(
    (value: string) => update({ [LIST_PARAM.SEARCH]: value, [LIST_PARAM.PAGE]: undefined }),
    [update],
  );

  const setFilter = useCallback(
    <K extends keyof F>(key: K, value: F[K]) =>
      update({ [key as string]: value as QueryValue, [LIST_PARAM.PAGE]: undefined }),
    [update],
  );

  /** Người dùng đang lọc (từ khóa / bộ lọc trên URL — không tính mặc định, cỡ trang, sắp xếp). */
  const hasUrlFilters = search !== '' || [...searchParams.keys()].some((key) => !RESERVED_KEYS.includes(key));

  /**
   * Xóa từ khóa + mọi bộ lọc trên URL, giữ cỡ trang và sắp xếp (nút "Xóa bộ lọc").
   * `keep`: bộ lọc giữ nguyên, vd trạng thái đang chọn ở hàng thẻ.
   */
  const clearFilters = useCallback(
    (keep: readonly (keyof F)[] = []) => {
      const changes: Record<string, QueryValue> = {
        [LIST_PARAM.SEARCH]: undefined,
        [LIST_PARAM.PAGE]: undefined,
      };
      new URLSearchParams(window.location.search).forEach((_, key) => {
        if (!RESERVED_KEYS.includes(key) && !keep.includes(key as keyof F)) changes[key] = undefined;
      });
      update(changes);
    },
    [update],
  );

  return {
    page,
    setPage,
    hasUrlFilters,
    clearFilters,
    pageSize,
    setPageSize,
    search,
    setSearch,
    filters,
    setFilter,
    sorting,
    params: { page, pageSize, search, sort, ...filters },
  };
}
