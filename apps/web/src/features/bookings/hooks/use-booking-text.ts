'use client';

import type { BookingItem } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { clocksOf } from '../booking-form';

/** Cách viết tên, giờ, số chỗ của một lượt, giống nhau ở mọi nơi. */
export function useBookingText() {
  const t = useTranslations('bookings');
  return useMemo(
    () => ({
      nameOf: ({ guestName }: Pick<BookingItem, 'guestName'>) => guestName ?? t('erasedName'),
      periodOf: (booking: Pick<BookingItem, 'startsAt' | 'endsAt'>) => {
        const { startTime, endTime } = clocksOf(booking);
        return `${startTime}–${endTime}`;
      },
      seatsOf: ({ seats }: { seats: readonly { number: number }[] }) =>
        t('seats', { numbers: seats.map(({ number }) => number).join(', ') }),
    }),
    [t],
  );
}
