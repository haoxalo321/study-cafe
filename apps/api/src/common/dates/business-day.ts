import { BUSINESS_UTC_OFFSET } from '@cafe/shared';

const DAY_MS = 86_400_000;

/** Bộ lọc "từ ngày – đến ngày" theo giờ Việt Nam, gồm cả hai đầu → khoảng thời điểm `[gte, lt)`. */
export function businessDayRange({ from, to }: { from?: string; to?: string }): { gte?: Date; lt?: Date } {
  const startOf = (day: string) => new Date(`${day}T00:00:00${BUSINESS_UTC_OFFSET}`);
  return {
    gte: from ? startOf(from) : undefined,
    // Việt Nam không đổi giờ mùa hè nên một ngày luôn đủ 24 giờ.
    lt: to ? new Date(startOf(to).getTime() + DAY_MS) : undefined,
  };
}
