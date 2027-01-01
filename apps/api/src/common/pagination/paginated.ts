import type { PageMeta } from '@cafe/shared';

/** Kết quả danh sách có phân trang. Interceptor chuyển thành `{ data, meta }`. */
export class Paginated<T> {
  constructor(
    readonly items: T[],
    readonly meta: PageMeta,
  ) {}

  map<U>(fn: (item: T) => U): Paginated<U> {
    return new Paginated(this.items.map(fn), this.meta);
  }
}

/** Bộ lọc của danh sách, không gồm trang + sắp xếp — phần dùng chung giữa danh sách và lượt đếm. */
export type ListFilters<Q> = Omit<Q, 'page' | 'pageSize' | 'sort'>;

export function toSkipTake(page: { page: number; pageSize: number }): { skip: number; take: number } {
  return { skip: (page.page - 1) * page.pageSize, take: page.pageSize };
}
