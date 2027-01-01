import { useTranslations } from 'next-intl';
import { Notice } from '@/components/common/notice';
import { timeOfDay } from '@/lib/format';
import type { useBookingDay } from '../hooks/use-booking-day';

/** Lần cập nhật gần nhất không thành công, đang hiển thị nội dung cũ. */
export function OutdatedNotice({
  day,
}: {
  day: Pick<ReturnType<typeof useBookingDay>, 'data' | 'isError' | 'isPaused' | 'dataUpdatedAt'>;
}) {
  const t = useTranslations('bookings');
  if (!day.data || !(day.isError || day.isPaused)) return null;
  return <Notice className="mb-4">{t('outdated', { time: timeOfDay(day.dataUpdatedAt) })}</Notice>;
}
