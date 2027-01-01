import { z } from 'zod';
import {
  BOOKING_CANCEL_REASON_MAX,
  BOOKING_GUEST_NAME_MAX,
  BOOKING_GUESTS_MAX,
  BOOKING_MONEY_MIN,
  BOOKING_NOTE_MAX,
  BOOKING_SEAT_REQUEST_MAX,
  BOOKING_SEATS_MAX,
  BOOKING_TOTALS_DAYS_MAX,
} from '../../constants/booking.js';
import type { Versioned } from '../../constants/record-version.js';
import type { BookingClosing } from '../../enums/booking.enum.js';
import { validationText } from '../../i18n/message-ref.js';
import { dateOnlySchema, requiredText, uuidSchema } from '../common/primitives.js';
import { priceSchema } from '../common/money.js';

export interface BookingItem extends Versioned {
  id: string;
  /** Trống = đã xóa sau thời hạn giữ (spec 07 §8). */
  guestName: string | null;
  guestCount: number;
  /** Loại bàn, nguyên chữ khách yêu cầu. */
  seatRequest: string | null;
  note: string | null;
  startsAt: string;
  endsAt: string;
  ticketTypeId: string | null;
  /** Tên combo lúc lưu. */
  ticketName: string | null;
  total: number;
  deposit: number;
  arrivedAt: string | null;
  closing: BookingClosing | null;
  cancelReason: string | null;
  /** Lúc ghi nhận vắng mặt hoặc hủy. */
  closedAt: string | null;
  createdAt: string;
  /** Theo số chỗ. */
  seats: { id: string; number: number }[];
}

export interface BookingDay {
  /** Giờ máy chủ, để trạng thái không phụ thuộc đồng hồ của thiết bị. */
  serverTime: string;
  /** Mọi lượt bắt đầu trong ngày, theo giờ. */
  items: BookingItem[];
}

export const bookingDayQuerySchema = z.object({ date: dateOnlySchema });
export type BookingDayQuery = z.infer<typeof bookingDayQuerySchema>;

/** Số lượt của một ngày, không tính lượt đã hủy (spec 10 BR-8). */
export interface BookingDayTotals {
  date: string;
  bookings: number;
  guests: number;
}

/** `days` ngày liền nhau, bắt đầu từ `from`. */
export const bookingTotalsQuerySchema = z.object({
  from: dateOnlySchema,
  days: z.coerce.number().int().min(1).max(BOOKING_TOTALS_DAYS_MAX),
});
export type BookingTotalsQuery = z.infer<typeof bookingTotalsQuerySchema>;

/** Chữ trên một dòng: xuống dòng và khoảng trắng thừa thành một dấu cách, để tin xác nhận luôn đọc lại được. */
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();
const line = (max: number) =>
  z
    .string()
    .overwrite(oneLine)
    .max(max, { error: validationText('maxLength', { max }) })
    .transform((text) => text || null)
    .nullable();

const moneySchema = priceSchema.refine((amount) => amount === 0 || amount >= BOOKING_MONEY_MIN, {
  error: validationText('moneyMin'),
});

export const saveBookingSchema = z
  .object({
    guestName: z.string().overwrite(oneLine).pipe(requiredText(BOOKING_GUEST_NAME_MAX)),
    guestCount: z
      .int({
        error: ({ input }) =>
          validationText(input === null || input === undefined ? 'required' : 'wholeNumber'),
      })
      .min(1)
      .max(BOOKING_GUESTS_MAX),
    seatRequest: line(BOOKING_SEAT_REQUEST_MAX),
    note: line(BOOKING_NOTE_MAX),
    startsAt: z.iso.datetime({ offset: true, error: validationText('required') }),
    endsAt: z.iso.datetime({ offset: true, error: validationText('required') }),
    ticketTypeId: uuidSchema.nullable(),
    total: moneySchema,
    deposit: moneySchema,
    seatIds: z
      .array(uuidSchema)
      .min(1, { error: validationText('seatRequired') })
      .max(BOOKING_SEATS_MAX)
      .refine((ids) => new Set(ids).size === ids.length, { error: validationText('invalid') }),
  })
  .refine(({ total, deposit }) => deposit <= total, {
    path: ['deposit'],
    error: validationText('depositMax'),
  });
export type SaveBookingInput = z.infer<typeof saveBookingSchema>;

export const cancelBookingSchema = z.object({ reason: line(BOOKING_CANCEL_REASON_MAX) });
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
