import { dateOnlySchema } from '@cafe/shared';
import { usePathname, useSearchParams } from 'next/navigation';
import { QUERY_PARAM } from '@/config/routes';
import { useToday } from '@/lib/hooks/use-today';

/** Ngày đang xem, nằm trên địa chỉ trang để tải lại hoặc gửi liên kết vẫn đúng ngày. Không ghi ngày là hôm nay. */
export function useShownDate() {
  const pathname = usePathname();
  const asked = dateOnlySchema.safeParse(useSearchParams().get(QUERY_PARAM.DATE)).data;
  const today = useToday();

  const date = asked ?? today;
  const hrefOf = (day: string) => (day === today ? pathname : `${pathname}?${QUERY_PARAM.DATE}=${day}`);
  const show = (day: string) => window.history.replaceState(null, '', hrefOf(day));

  return { date, today, listHref: hrefOf(date), show };
}
