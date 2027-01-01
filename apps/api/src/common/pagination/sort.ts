import { SortDirection, type SortSpec } from '@cafe/shared';

/** Field sắp xếp của 1 danh sách → `orderBy` Prisma theo hướng người dùng chọn. */
export type OrderByMap<F extends string, O> = Record<F, (direction: SortDirection) => O>;

/**
 * `orderBy` của danh sách phân trang: cột người dùng chọn (`?sort=`) hoặc thứ tự mặc định, luôn kèm `id` cuối cùng
 * để các dòng trùng giá trị không đổi chỗ giữa các trang (phân trang offset cần thứ tự toàn phần).
 */
export function listOrderBy<F extends string, O extends object>(
  sort: SortSpec<F> | undefined,
  map: OrderByMap<F, O>,
  fallback: O[],
): O[] {
  // Mọi bảng đều có khóa `id`; generic không biết tên cột nên ép kiểu tại đây (1 chỗ).
  const byId = { id: SortDirection.ASC } as O;
  return sort ? [map[sort.field](sort.direction), byId] : [...fallback, byId];
}
