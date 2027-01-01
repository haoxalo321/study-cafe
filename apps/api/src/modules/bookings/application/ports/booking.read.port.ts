import type { BookingItem } from '@cafe/shared';

export const BOOKING_READ = Symbol('BOOKING_READ');

export interface BookingReadPort {
  /** Mọi lượt bắt đầu trong ngày, theo giờ bắt đầu rồi giờ tạo. */
  onDate(date: string): Promise<BookingItem[]>;
}
