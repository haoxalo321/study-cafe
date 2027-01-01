import { BOOKING_HOLD_MINUTES, BOOKING_SOON_MINUTES } from '../constants/booking.js';
import { businessDateOf, type Instant, millisOf, MINUTE_MS } from '../constants/time.js';
import { BookingClosing, BookingStatus } from '../enums/booking.enum.js';

/** Các mốc đã lưu của một lượt giữ chỗ, đủ để tính mọi thứ còn lại. */
export interface BookingMilestones<T extends Instant = Instant> {
  startsAt: T;
  endsAt: T;
  deposit: number;
  arrivedAt: T | null;
  closing: BookingClosing | null;
}

/** Giữ chỗ cho khách đến lúc nào: chưa cọc là 15 phút sau giờ hẹn, đã cọc là hết giờ đã giữ (spec 07 BR-2). */
export function heldUntil({ startsAt, endsAt, deposit }: BookingMilestones): number {
  const end = millisOf(endsAt);
  return deposit > 0 ? end : Math.min(end, millisOf(startsAt) + BOOKING_HOLD_MINUTES * MINUTE_MS);
}

/** Trạng thái tại thời điểm `now` (spec 07 §3). Web và API cùng dùng nên không bao giờ hiểu khác nhau. */
export function bookingStatus(booking: BookingMilestones, now: number): BookingStatus {
  if (booking.closing) return booking.closing;
  if (booking.arrivedAt) return BookingStatus.ARRIVED;
  if (now >= heldUntil(booking)) return BookingStatus.NO_SHOW;
  const untilStart = millisOf(booking.startsAt) - now;
  if (untilStart < 0) return BookingStatus.LATE;
  return untilStart <= BOOKING_SOON_MINUTES * MINUTE_MS ? BookingStatus.SOON : BookingStatus.BOOKED;
}

/** Lượt không còn giữ chỗ nữa. */
export const ENDED_STATUSES: readonly BookingStatus[] = [BookingStatus.NO_SHOW, BookingStatus.CANCELLED];
/** Lượt còn giữ chỗ trong khung giờ của nó. Lượt vắng mặt và lượt đã hủy thì không. */
export const keepsSeats = (booking: BookingMilestones, now: number): boolean =>
  !ENDED_STATUSES.includes(bookingStatus(booking, now));

/** Khoảng giờ nửa mở: lượt 14–18h và lượt 18–22h không chồng nhau (BR-5). */
export const overlaps = (
  a: Pick<BookingMilestones, 'startsAt' | 'endsAt'>,
  b: Pick<BookingMilestones, 'startsAt' | 'endsAt'>,
): boolean => millisOf(a.startsAt) < millisOf(b.endsAt) && millisOf(b.startsAt) < millisOf(a.endsAt);

export const BookingAction = {
  ARRIVE: 'ARRIVE',
  EDIT: 'EDIT',
  NO_SHOW: 'NO_SHOW',
  CANCEL: 'CANCEL',
  REOPEN: 'REOPEN',
} as const;
export type BookingAction = (typeof BookingAction)[keyof typeof BookingAction];

/** Khách chưa đến và chỗ vẫn đang giữ. */
export const WAITING_STATUSES: readonly BookingStatus[] = [
  BookingStatus.BOOKED,
  BookingStatus.SOON,
  BookingStatus.LATE,
];

/** Việc làm được với lượt này lúc `now`. Web chỉ hiển thị các việc này, API từ chối các việc khác. */
export function canDo(action: BookingAction, booking: BookingMilestones, now: number): boolean {
  // Hết giờ đã giữ thì lượt là chuyện đã qua, không sửa lại.
  if (now >= millisOf(booking.endsAt)) return false;
  const status = bookingStatus(booking, now);
  const waiting = WAITING_STATUSES.includes(status);
  switch (action) {
    case BookingAction.ARRIVE:
      // Khách đến sau hạn chờ vẫn nhận được, nếu chỗ chưa giữ cho người khác.
      return (
        (waiting || status === BookingStatus.NO_SHOW) &&
        businessDateOf(now) === businessDateOf(millisOf(booking.startsAt))
      );
    case BookingAction.EDIT:
      return status !== BookingStatus.CANCELLED;
    case BookingAction.NO_SHOW:
      return status === BookingStatus.LATE;
    case BookingAction.CANCEL:
      return waiting;
    case BookingAction.REOPEN:
      // Hoàn tác mà vẫn ra "Vắng mặt" vì đã hết hạn chờ thì không có ích gì.
      return (
        status === BookingStatus.ARRIVED ||
        status === BookingStatus.CANCELLED ||
        (booking.closing === BookingClosing.NO_SHOW && now < heldUntil(booking))
      );
  }
}
