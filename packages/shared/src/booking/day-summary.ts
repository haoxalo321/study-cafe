import { CLOSING_MINUTE, OPENING_MINUTE } from '../constants/booking.js';
import { HOUR_MINUTES, instantAt } from '../constants/time.js';
import { BookingStatus } from '../enums/booking.enum.js';
import type { BookingItem } from '../schemas/bookings/booking.schema.js';
import {
  type BookingMilestones,
  bookingStatus,
  ENDED_STATUSES,
  keepsSeats,
  overlaps,
  WAITING_STATUSES,
} from './booking-status.js';

export interface BookingCount {
  bookings: number;
  guests: number;
}

/** Số lượt và số khách trong ngày. Ba nhóm đầu cộng lại đúng bằng `all` (spec 10 BR-6). */
export function dayCounts(
  items: readonly (BookingMilestones & Pick<BookingItem, 'guestCount'>)[],
  now: number,
): Record<'waiting' | 'arrived' | 'ended' | 'all', BookingCount> {
  const countOf = (statuses?: readonly BookingStatus[]): BookingCount => {
    const found = statuses ? items.filter((item) => statuses.includes(bookingStatus(item, now))) : items;
    return { bookings: found.length, guests: found.reduce((sum, { guestCount }) => sum + guestCount, 0) };
  };
  return {
    waiting: countOf(WAITING_STATUSES),
    arrived: countOf([BookingStatus.ARRIVED]),
    ended: countOf(ENDED_STATUSES),
    all: countOf(),
  };
}

export interface HourSeats {
  /** Số phút từ 0 giờ. */
  from: number;
  to: number;
  /** Số chỗ khác nhau có lượt giữ trong khoảng này. */
  seats: number;
}

/** Số chỗ được giữ trong từng giờ từ lúc mở cửa đến lúc đóng cửa, không tính lượt vắng mặt và đã hủy (spec 10 BR-7). */
export function seatsByHour(
  items: readonly (BookingMilestones & { seats: readonly { id: string }[] })[],
  date: string,
  now: number,
): HourSeats[] {
  const kept = items.filter((item) => keepsSeats(item, now));
  const hours: HourSeats[] = [];
  for (let from = OPENING_MINUTE; from < CLOSING_MINUTE; from = hours.at(-1)!.to) {
    const to = (Math.floor(from / HOUR_MINUTES) + 1) * HOUR_MINUTES;
    const hour = { startsAt: instantAt(date, from), endsAt: instantAt(date, to) };
    const seatIds = kept
      .filter((item) => overlaps(item, hour))
      .flatMap(({ seats }) => seats.map(({ id }) => id));
    hours.push({ from, to, seats: new Set(seatIds).size });
  }
  return hours;
}
