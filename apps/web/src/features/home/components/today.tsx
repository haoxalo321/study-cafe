import { dayCounts } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { DetailLayout, SectionCard } from '@/components/common/detail';
import { LoadError } from '@/components/common/load-error';
import { MetricStrip } from '@/components/common/metric-strip';
import { ROUTES } from '@/config/routes';
import { OutdatedNotice, useBookingDay } from '@/features/bookings';
import type { useFloorPlan } from '@/features/floor-plan';
import { ExpectedGuests } from './expected-guests';
import { SeatsByHour } from './seats-by-hour';

/** Ba khối lấy từ các lượt giữ của hôm nay, dùng chung dữ liệu với trang Giữ chỗ. `aside`: khối nằm cạnh biểu đồ. */
export function Today({
  date,
  plan,
  aside,
}: {
  date: string;
  plan: ReturnType<typeof useFloorPlan>;
  aside: ReactNode;
}) {
  const t = useTranslations('home');
  const tBookings = useTranslations('bookings');
  const day = useBookingDay(date);
  const failed = plan.data ? day : plan;
  const loaded = plan.data && day.data && { plan: plan.data, items: day.data.items, date, now: day.now };

  if (!loaded && failed.error)
    return (
      <>
        <SectionCard title={t('today')}>
          <LoadError error={failed.error} onRetry={() => void failed.refetch()} />
        </SectionCard>
        {aside}
      </>
    );

  const counts = loaded && dayCounts(loaded.items, loaded.now);
  const metric = (key: 'waiting' | 'arrived' | 'ended' | 'all') => ({
    label: t(`count.${key}`),
    value: counts?.[key].bookings,
    sub: counts ? tBookings('guests', { count: counts[key].guests }) : ' ',
  });
  return (
    <>
      <div>
        <OutdatedNotice day={day} />
        <ExpectedGuests {...loaded} />
      </div>
      <section aria-label={t('today')} className="bg-card rounded-xl shadow-xs">
        <MetricStrip
          items={[
            metric('waiting'),
            metric('arrived'),
            metric('ended'),
            { ...metric('all'), href: ROUTES.BOOKINGS },
          ]}
        />
      </section>
      <DetailLayout main={<SeatsByHour {...loaded} />} aside={aside} />
    </>
  );
}
