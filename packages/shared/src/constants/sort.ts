/**
 * Sắp xếp danh sách: query `?sort=<field>:<asc|desc>` (api-contract.md). Mỗi danh sách chỉ nhận các field khai báo
 * ở đây — api ánh xạ field → cột/quan hệ DB, web gắn field vào tiêu đề cột.
 */
export const SortDirection = { ASC: 'asc', DESC: 'desc' } as const;
export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];
export const SORT_DIRECTIONS = Object.values(SortDirection);

export const SORT_SEPARATOR = ':';

export interface SortSpec<F extends string = string> {
  field: F;
  direction: SortDirection;
}

/** Ghi lên URL/query: `{ field: 'name', direction: 'asc' }` → `name:asc`. */
export function formatSort(sort: SortSpec): string {
  return `${sort.field}${SORT_SEPARATOR}${sort.direction}`;
}

/** Đọc `name:asc` → SortSpec; sai định dạng / field không có trong `fields` → undefined. */
export function parseSort<F extends string>(
  value: string | undefined,
  fields: readonly F[],
): SortSpec<F> | undefined {
  if (!value) return undefined;
  const [field = '', direction = ''] = value.split(SORT_SEPARATOR);
  if (!(fields as readonly string[]).includes(field) || !(SORT_DIRECTIONS as string[]).includes(direction)) {
    return undefined;
  }
  return { field: field as F, direction: direction as SortDirection };
}
