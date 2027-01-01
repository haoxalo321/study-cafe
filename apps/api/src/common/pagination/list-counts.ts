import type { ListCounts } from '@cafe/shared';

/** Kết quả `GROUP BY` 1 cột → số của mọi giá trị (thiếu = 0) + tổng. */
export function toListCounts<K extends string>(
  values: readonly K[],
  groups: Iterable<readonly [K, number]>,
): ListCounts<K> {
  const by = Object.fromEntries(values.map((v) => [v, 0])) as Record<K, number>;
  let total = 0;
  for (const [value, count] of groups) {
    by[value] += count;
    total += count;
  }
  return { total, by };
}

/** Đếm riêng từng giá trị — cho trạng thái suy ra (theo giờ / ngày hiện tại), không `GROUP BY` được. */
export async function countEach<K extends string>(
  values: readonly K[],
  count: (value: K) => Promise<number>,
): Promise<Record<K, number>> {
  const counts = await Promise.all(values.map(async (v) => [v, await count(v)] as const));
  return toListCounts(values, counts).by;
}
