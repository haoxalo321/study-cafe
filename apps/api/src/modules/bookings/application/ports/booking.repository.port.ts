import type { BookingClosing, BookingMilestones, SaveBookingInput } from '@cafe/shared';
import type { OverlappingBooking, Period } from '../../domain/booking-rules.js';

export const BOOKING_REPOSITORY = Symbol('BOOKING_REPOSITORY');

export interface StoredBooking extends BookingMilestones<Date> {
  guestCount: number;
  ticketTypeId: string | null;
  ticketName: string | null;
  seatIds: string[];
}

export interface BookingData
  extends
    Period,
    Pick<
      SaveBookingInput,
      'guestName' | 'guestCount' | 'seatRequest' | 'note' | 'ticketTypeId' | 'total' | 'deposit' | 'seatIds'
    > {
  ticketName: string | null;
}

/** Gọi trong transaction. */
export interface BookingRepositoryPort {
  /**
   * Các lần ghi giữ chỗ chạy lần lượt đến hết transaction, người đang xem không bị chặn. Gọi đầu tiên: nhờ vậy không có
   * hai transaction giữ dòng của nhau rồi cùng chờ.
   */
  lock(): Promise<void>;
  find(id: string): Promise<StoredBooking | null>;
  /** Lượt khác chưa đóng, chung ít nhất một chỗ và chồng giờ. Theo giờ bắt đầu. */
  overlapping(seatIds: string[], period: Period, exceptId: string | null): Promise<OverlappingBooking[]>;
  create(data: BookingData): Promise<string>;
  /** Thay toàn bộ nội dung và chỗ. Lượt đã ghi vắng mặt thì được mở lại. */
  update(id: string, data: BookingData): Promise<void>;
  arrive(id: string, at: Date): Promise<void>;
  close(ids: string[], closing: BookingClosing, at: Date, reason?: string | null): Promise<void>;
  /** Bỏ dấu đã đến, vắng mặt hoặc hủy. */
  reopen(id: string): Promise<void>;
}
