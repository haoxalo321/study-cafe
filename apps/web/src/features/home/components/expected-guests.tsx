import { type BookingItem, BookingStatus, bookingStatus, type FloorPlanData } from '@cafe/shared';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SectionCard } from '@/components/common/detail';
import { MoreLink } from '@/components/common/more-link';
import { Skeleton } from '@/components/ui/skeleton';
import { bookingsUrl, QUERY_PARAM, ROUTES, SUB_PAGE } from '@/config/routes';
import { BookingDetailDialog, BookingRow, EXPECTED_STATUSES, useBookingText } from '@/features/bookings';
import { timeOfDay } from '@/lib/format';

const ROWS_MAX = 5;

interface Loaded {
  items: readonly BookingItem[];
  now: number;
  plan: FloorPlanData;
}

/** Khách trễ hẹn và khách sắp đến (spec 10 BR-3 đến BR-5). Sửa, đổi chỗ và sơ đồ thì mở ở trang Giữ chỗ. */
export function ExpectedGuests({ items, now, plan }: Partial<Loaded>) {
  const t = useTranslations('home.expected');
  return items && now !== undefined && plan ? (
    <Guests items={items} now={now} plan={plan} />
  ) : (
    <SectionCard title={t('title')}>
      <Skeleton className="h-14" />
    </SectionCard>
  );
}

function Guests({ items, now, plan }: Loaded) {
  const t = useTranslations('home.expected');
  const router = useRouter();
  const { nameOf } = useBookingText();
  const [openId, setOpenId] = useState<string>();
  const expected = items.filter((item) => EXPECTED_STATUSES.includes(bookingStatus(item, now)));
  const next = items.find((item) => bookingStatus(item, now) === BookingStatus.BOOKED);
  const showOnMap = (id: string) => router.push(bookingsUrl({ [QUERY_PARAM.ON_MAP]: id }));
  const edit = ({ id }: BookingItem) => router.push(bookingsUrl({ [SUB_PAGE.EDIT]: id }));
  const move = ({ id }: BookingItem) => router.push(bookingsUrl({ [SUB_PAGE.MOVE]: id }));

  return (
    <SectionCard
      flush={expected.length > 0}
      title={t('title')}
      actions={
        expected.length > ROWS_MAX && (
          <MoreLink href={ROUTES.BOOKINGS}>{t('all', { count: expected.length })}</MoreLink>
        )
      }
    >
      {expected.length > 0 ? (
        <ul className="divide-y">
          {expected.slice(0, ROWS_MAX).map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              now={now}
              selected={false}
              showStatus
              onOpen={() => setOpenId(booking.id)}
              onSelect={() => showOnMap(booking.id)}
              onEdit={() => edit(booking)}
              onMove={() => move(booking)}
            />
          ))}
        </ul>
      ) : (
        <p role="status" className="text-muted-foreground text-sm wrap-anywhere">
          {next ? t('next', { time: timeOfDay(next.startsAt), name: nameOf(next) }) : t('none')}
        </p>
      )}
      <BookingDetailDialog
        booking={items.find(({ id }) => id === openId)}
        now={now}
        plan={plan}
        onClose={() => setOpenId(undefined)}
        onShowOnMap={showOnMap}
        onEdit={edit}
        onMove={move}
      />
    </SectionCard>
  );
}
