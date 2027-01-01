import type { BookingDayTotals, BookingItem } from '@cafe/shared';

export const BOOKING_READ = Symbol('BOOKING_READ');

export interface BookingReadPort {
  /** Mọi lượt bắt đầu trong ngày, theo giờ bắt đầu rồi giờ tạo. */
  onDate(date: string): Promise<BookingItem[]>;
  /** Số lượt chưa hủy theo ngày, gồm cả hai đầu. Ngày không có lượt nào thì không có dòng. */
  totalsBetween(from: string, to: string): Promise<BookingDayTotals[]>;
}
