import { businessDateOf, dateOnlySchema } from '@cafe/shared';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCurrentMinute } from '@/lib/hooks/use-current-minute';

const DATE_PARAM = 'date';

/** Ngày đang xem, nằm trên địa chỉ trang để tải lại hoặc gửi liên kết vẫn đúng ngày. Không ghi ngày là hôm nay. */
export function useShownDate() {
  const minute = useCurrentMinute();
  const pathname = usePathname();
  const asked = dateOnlySchema.safeParse(useSearchParams().get(DATE_PARAM)).data;
  /** Trống lúc dựng ở máy chủ: chưa biết giờ của trình duyệt. */
  const today = minute === null ? '' : businessDateOf(minute);

  const date = asked ?? today;
  const hrefOf = (day: string) => (day === today ? pathname : `${pathname}?${DATE_PARAM}=${day}`);
  const show = (day: string) => window.history.replaceState(null, '', hrefOf(day));

  return { date, today, listHref: hrefOf(date), show };
}
