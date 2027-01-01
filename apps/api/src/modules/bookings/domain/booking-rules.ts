import {
  addDays,
  BOOKING_DAYS_AHEAD,
  type BookingMilestones,
  businessDateOf,
  clockOf,
  CLOSING_MINUTE,
  keepsSeats,
  minuteOfDay,
  OPENING_MINUTE,
} from '@cafe/shared';
import {
  BookingPeriodError,
  NotEnoughRoomError,
  SeatTakenError,
  SeatUnavailableError,
} from './booking.errors.js';

export interface Period {
  startsAt: Date;
  endsAt: Date;
}

/** Chỗ nhân viên chọn cho một lượt. */
export interface ChosenSeat {
  id: string;
  number: number;
  capacity: number;
  paused: boolean;
}

/** Lượt khác có giờ chồng lên, kèm số chỗ bị trùng. */
export interface OverlappingBooking extends BookingMilestones<Date> {
  id: string;
  seatNumbers: number[];
}

/**
 * Giờ giữ nằm trong giờ mở cửa của cùng một ngày, trước tối đa 60 ngày (spec 07 BR-1), và lưu xong phải còn giữ được chỗ:
 * không tạo lượt vừa lưu đã thành "Vắng mặt".
 */
export function checkPeriod(booking: BookingMilestones<Date>, now: Date): void {
  const [start, end] = [booking.startsAt.getTime(), booking.endsAt.getTime()];
  const date = businessDateOf(start);
  if (end <= start) throw BookingPeriodError.endBeforeStart();
  if (minuteOfDay(date, start) < OPENING_MINUTE) throw BookingPeriodError.outsideOpening('startsAt');
  if (minuteOfDay(date, end) > CLOSING_MINUTE) throw BookingPeriodError.outsideOpening('endsAt');
  if (date > addDays(businessDateOf(now.getTime()), BOOKING_DAYS_AHEAD)) throw BookingPeriodError.tooFar();
  if (now >= booking.endsAt || !keepsSeats(booking, now.getTime())) throw BookingPeriodError.past();
}

/** `chosen` thiếu chỗ nào thì chỗ đó đã ngưng dùng. */
export function checkUsable(chosen: ChosenSeat[], seatIds: readonly string[]): void {
  if (chosen.length < seatIds.length) throw new SeatUnavailableError();
  const paused = chosen.find((seat) => seat.paused);
  if (paused) throw new SeatUnavailableError(paused.number);
}

/** Các chỗ đủ cho số khách (BR-10). */
export function checkRoom(chosen: ChosenSeat[], guestCount: number): void {
  const room = chosen.reduce((sum, seat) => sum + seat.capacity, 0);
  if (room < guestCount) throw new NotEnoughRoomError(room, guestCount);
}

/** Lượt nào còn giữ chỗ thì báo vướng (BR-5). Trả về các lượt đã hết hạn chờ, chỗ của chúng được trả lại (BR-3). */
export function expiredAmong(others: OverlappingBooking[], now: Date): string[] {
  const blocking = others.find((other) => keepsSeats(other, now.getTime()));
  if (blocking) {
    const date = businessDateOf(blocking.startsAt.getTime());
    const clock = (at: Date) => clockOf(minuteOfDay(date, at.getTime()));
    throw new SeatTakenError({
      number: Math.min(...blocking.seatNumbers),
      from: clock(blocking.startsAt),
      to: clock(blocking.endsAt),
    });
  }
  return others.map(({ id }) => id);
}
