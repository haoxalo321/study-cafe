import { Inject, Injectable } from '@nestjs/common';
import type { BookingDay, BookingDayQuery } from '@cafe/shared';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { BOOKING_READ, type BookingReadPort } from './ports/booking.read.port.js';

@Injectable()
export class BookingQueries {
  constructor(
    @Inject(BOOKING_READ) private readonly read: BookingReadPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  async day({ date }: BookingDayQuery): Promise<BookingDay> {
    const items = await this.read.onDate(date);
    return { serverTime: this.clock.now().toISOString(), items };
  }
}
