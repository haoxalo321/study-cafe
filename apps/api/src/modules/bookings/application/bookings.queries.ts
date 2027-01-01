import { Inject, Injectable } from '@nestjs/common';
import {
  addDays,
  type BookingDay,
  type BookingDayQuery,
  type BookingDayTotals,
  type BookingTotalsQuery,
} from '@cafe/shared';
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

  /** Đủ mọi ngày được hỏi, theo thứ tự. */
  async dailyTotals({ from, days }: BookingTotalsQuery): Promise<BookingDayTotals[]> {
    const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
    const totals = await this.read.totalsBetween(from, addDays(from, days - 1));
    const byDate = new Map(totals.map((total) => [total.date, total]));
    return dates.map((date) => byDate.get(date) ?? { date, bookings: 0, guests: 0 });
  }
}
