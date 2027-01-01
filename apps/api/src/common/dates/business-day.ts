import { DAY_MS, instantAt } from '@cafe/shared';

/** Bộ lọc "từ ngày – đến ngày" theo giờ Việt Nam, gồm cả hai đầu → khoảng thời điểm `[gte, lt)`. */
export function businessDayRange({ from, to }: { from?: string; to?: string }): { gte?: Date; lt?: Date } {
  return {
    gte: from ? instantAt(from, 0) : undefined,
    // Việt Nam không đổi giờ mùa hè nên một ngày luôn đủ 24 giờ.
    lt: to ? new Date(instantAt(to, 0).getTime() + DAY_MS) : undefined,
  };
}
