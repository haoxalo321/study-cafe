import { type BookingItem, BookingStatus, bookingStatus, keepsSeats, millisOf } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import type { SeatGroup, SeatMark } from '@/features/floor-plan';
import { BOOKING_LOOK } from '../booking-look';
import { clocksOf } from '../booking-form';
import { useBookingText } from './use-booking-text';

const ON_MAP = [BookingStatus.LATE, BookingStatus.SOON, BookingStatus.BOOKED, BookingStatus.ARRIVED] as const;

/**
 * Lượt giữ của từng chỗ để vẽ lên sơ đồ: lượt gần nhất hiển thị giờ, các lượt sau kể trong câu mô tả. Hôm nay thì bỏ các
 * lượt đã hết giờ, xem ngày cũ thì còn đủ.
 */
export function useBookingMarks(items: readonly BookingItem[], now: number, isPastDay: boolean) {
  const label = useTranslations('label');
  const text = useBookingText();
  return useMemo(() => {
    const bySeat = new Map<string, BookingItem[]>();
    for (const item of items) {
      if (!keepsSeats(item, now) || (!isPastDay && millisOf(item.endsAt) <= now)) continue;
      for (const { id } of item.seats) bySeat.set(id, [...(bySeat.get(id) ?? []), item]);
    }
    const marks = new Map<string, SeatMark>();
    const seatIds = new Map<BookingStatus, Set<string>>(ON_MAP.map((status) => [status, new Set()]));
    for (const [seatId, bookings] of bySeat) {
      const [first] = bookings;
      if (!first) continue;
      const status = bookingStatus(first, now);
      const more = bookings.length - 1;
      marks.set(seatId, {
        ...BOOKING_LOOK[status],
        label: bookings
          .map(
            (item) =>
              `${label(`bookingStatus.${bookingStatus(item, now)}`)} ${text.periodOf(item)}, ${text.nameOf(item)}`,
          )
          .join('. '),
        caption: clocksOf(first).startTime + (more > 0 ? ` +${more}` : ''),
      });
      seatIds.get(status)?.add(seatId);
    }
    const groups: SeatGroup[] = ON_MAP.map((status) => ({
      key: status,
      label: label(`bookingStatus.${status}`),
      ...BOOKING_LOOK[status],
      seatIds: seatIds.get(status)!,
    }));
    return { marks, groups, bySeat };
  }, [items, now, isPastDay, label, text]);
}
