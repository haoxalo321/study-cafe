import {
  BOOKING_DAYS_AHEAD,
  clockOf,
  CLOSING_MINUTE,
  ErrorCode,
  OPENING_MINUTE,
  type SaveBookingInput,
} from '@cafe/shared';
import { ConflictError, NotFoundError, ValidationError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

const fieldError = (field: keyof SaveBookingInput, message: string) => [{ field, message }];

export class BookingNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('bookings.error.notFound'));
  }
}

/** Giờ giữ không hợp lệ, báo ngay ở ô cần sửa. */
export class BookingPeriodError extends ValidationError {
  private constructor(field: 'startsAt' | 'endsAt', message: string) {
    super(ErrorCode.BOOKING_PERIOD_INVALID, message, fieldError(field, message));
  }

  static readonly endBeforeStart = () =>
    new BookingPeriodError('endsAt', msg('bookings.error.endBeforeStart'));
  static readonly outsideOpening = (field: 'startsAt' | 'endsAt') =>
    new BookingPeriodError(
      field,
      msg('bookings.error.outsideOpening', { from: clockOf(OPENING_MINUTE), to: clockOf(CLOSING_MINUTE) }),
    );
  static readonly tooFar = () =>
    new BookingPeriodError('startsAt', msg('bookings.error.tooFar', { days: BOOKING_DAYS_AHEAD }));
  static readonly past = () => new BookingPeriodError('startsAt', msg('bookings.error.past'));
}

export class SeatTakenError extends ConflictError {
  constructor(seat: { number: number; from: string; to: string }) {
    const message = msg('bookings.error.seatTaken', seat);
    super(ErrorCode.BOOKING_SEAT_TAKEN, message, fieldError('seatIds', message));
  }
}

export class SeatUnavailableError extends ConflictError {
  constructor(number?: number) {
    const message =
      number === undefined ? msg('bookings.error.seatRetired') : msg('bookings.error.seatPaused', { number });
    super(ErrorCode.BOOKING_SEAT_UNAVAILABLE, message, fieldError('seatIds', message));
  }
}

export class NotEnoughRoomError extends ValidationError {
  constructor(room: number, guests: number) {
    const message = msg('bookings.error.capacity', { room, guests });
    super(ErrorCode.BOOKING_CAPACITY, message, fieldError('seatIds', message));
  }
}

export class TicketNotOnSaleError extends ConflictError {
  constructor() {
    const message = msg('bookings.error.ticketStopped');
    super(ErrorCode.CONFLICT, message, fieldError('ticketTypeId', message));
  }
}

/** Trạng thái hiện tại không cho làm việc này, thường vì người khác vừa thao tác. */
export class BookingStatusError extends ConflictError {
  constructor() {
    super(ErrorCode.BOOKING_STATUS_CONFLICT, msg('bookings.error.status'));
  }
}
