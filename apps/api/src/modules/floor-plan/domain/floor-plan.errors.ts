import { ErrorCode } from '@cafe/shared';
import { ConflictError, NotFoundError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

export class SeatNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('floor-plan.error.seatNotFound'));
  }
}

export class SeatHasBookingsError extends ConflictError {
  constructor(seat: { number: number; count: number }) {
    super(ErrorCode.SEAT_HAS_BOOKINGS, msg('floor-plan.error.seatHasBookings', seat));
  }
}

export class ZoneNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('floor-plan.error.zoneNotFound'));
  }
}

export class SeatTypeNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('floor-plan.error.seatTypeNotFound'));
  }
}

export class SeatNumberTakenError extends ConflictError {
  constructor(number: number) {
    super(ErrorCode.SEAT_NUMBER_TAKEN, msg('floor-plan.error.numberTaken', { number }));
  }
}

export class ZoneNameTakenError extends ConflictError {
  constructor() {
    const message = msg('floor-plan.error.zoneNameTaken');
    super(ErrorCode.ZONE_NAME_TAKEN, message, [{ field: 'name', message }]);
  }
}

export class SeatTypeNameTakenError extends ConflictError {
  constructor() {
    const message = msg('floor-plan.error.seatTypeNameTaken');
    super(ErrorCode.SEAT_TYPE_NAME_TAKEN, message, [{ field: 'name', message }]);
  }
}

export class FloorPlanNotEmptyError extends ConflictError {
  constructor() {
    super(ErrorCode.FLOOR_PLAN_NOT_EMPTY, msg('floor-plan.error.notEmpty'));
  }
}
