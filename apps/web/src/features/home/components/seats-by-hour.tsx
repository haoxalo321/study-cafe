import {
  type BookingItem,
  clockOf,
  type FloorPlanData,
  HOUR_MINUTES,
  minuteOfDay,
  seatsByHour,
} from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { ColumnChart } from '@/components/common/column-chart';
import { SectionCard } from '@/components/common/detail';
import { Skeleton } from '@/components/ui/skeleton';

/** 17 cột: ghi nhãn cách một cột để số giờ không dính nhau trên điện thoại. */
const LABEL_EVERY = 2;

interface Loaded {
  items: readonly BookingItem[];
  date: string;
  now: number;
  plan: FloorPlanData;
}

/** Hôm nay giờ nào đông (spec 10 BR-7). */
export function SeatsByHour({ items, date, now, plan }: Partial<Loaded>) {
  const t = useTranslations('home.hours');
  return (
    <SectionCard title={t('title')}>
      {items && date && now !== undefined && plan ? (
        <Chart items={items} date={date} now={now} plan={plan} />
      ) : (
        <Skeleton className="h-52" />
      )}
    </SectionCard>
  );
}

function Chart({ items, date, now, plan }: Loaded) {
  const t = useTranslations('home.hours');
  const tBookings = useTranslations('bookings');
  const hours = seatsByHour(items, date, now);
  const minute = minuteOfDay(date, now);
  const peak = hours.reduce((most, hour) => (hour.seats > most.seats ? hour : most));

  if (peak.seats === 0)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        {items.length === 0 ? tBookings('empty') : t('none')}
      </p>
    );
  return (
    <>
      <p className="mb-4 text-sm">
        {t('peak', { time: clockOf(peak.from), seats: peak.seats, total: plan.seats.length })}
      </p>
      <ColumnChart
        label={t('title')}
        labelEvery={LABEL_EVERY}
        columns={hours.map(({ from, to, seats }) => ({
          key: String(from),
          label: String(Math.floor(from / HOUR_MINUTES)),
          name: `${clockOf(from)}–${clockOf(to)}`,
          value: seats,
          isNow: minute >= from && minute < to,
        }))}
      />
    </>
  );
}
