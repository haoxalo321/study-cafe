import {
  type BookingItem,
  businessDateOf,
  clockOf,
  CLOSING_MINUTE,
  foldText,
  instantAt,
  keepsSeats,
  millisOf,
  minuteOfClock,
  minuteOfDay,
  OPENING_MINUTE,
  overlaps,
  type ReadMessageResult,
  saveBookingSchema,
  type TicketTypeItem,
} from '@cafe/shared';
import type { FieldErrors, Resolver } from 'react-hook-form';
import { toAmount } from '@/components/common/money-field';
import { requestResolver } from '@/lib/forms/request-resolver';

/** Chữ trong các ô. Giờ là giờ Việt Nam dạng `HH:mm`, giờ đóng cửa là `24:00`. */
export interface BookingFormValues {
  guestName: string;
  date: string;
  startTime: string;
  endTime: string;
  guestCount: string;
  seatRequest: string;
  note: string;
  ticketTypeId: string;
  total: string;
  deposit: string;
  /** Trống = dùng chỗ hệ thống gợi ý. */
  seatIds: string[] | null;
}

export const emptyBooking = (date: string): BookingFormValues => ({
  guestName: '',
  date,
  startTime: '',
  endTime: '',
  guestCount: '',
  seatRequest: '',
  note: '',
  ticketTypeId: '',
  total: '',
  deposit: '',
  seatIds: null,
});

/** Ngày và giờ trên đồng hồ quán của một lượt. */
export function clocksOf({ startsAt, endsAt }: Pick<BookingItem, 'startsAt' | 'endsAt'>) {
  const date = businessDateOf(millisOf(startsAt));
  const clock = (at: string) => clockOf(minuteOfDay(date, millisOf(at)));
  return { date, startTime: clock(startsAt), endTime: clock(endsAt) };
}

export const bookingToForm = (booking: BookingItem): BookingFormValues => ({
  ...clocksOf(booking),
  guestName: booking.guestName ?? '',
  guestCount: String(booking.guestCount),
  seatRequest: booking.seatRequest ?? '',
  note: booking.note ?? '',
  ticketTypeId: booking.ticketTypeId ?? '',
  total: String(booking.total),
  deposit: String(booking.deposit),
  seatIds: booking.seats.map(({ id }) => id),
});

/** Ô nào tin không có hoặc không chắc thì để trống, không giữ chữ cũ (BR-19). */
export function messageToForm(
  { values }: ReadMessageResult,
  tickets: readonly TicketTypeItem[],
): BookingFormValues {
  const text = (value: number | undefined) => (value === undefined ? '' : String(value));
  return {
    guestName: values.guestName ?? '',
    date: values.date ?? '',
    startTime: values.startTime ?? '',
    endTime: values.endTime ?? '',
    guestCount: text(values.guestCount),
    seatRequest: values.seatRequest ?? '',
    note: values.note ?? '',
    ticketTypeId: ticketNamed(values.ticketName, tickets)?.id ?? '',
    total: text(values.total),
    deposit: text(values.deposit),
    seatIds: null,
  };
}

const sameName = (a: string, b: string) =>
  foldText(a).replace(/\s+/g, ' ') === foldText(b).replace(/\s+/g, ' ');
export const ticketNamed = (name: string | undefined, tickets: readonly TicketTypeItem[]) =>
  name === undefined ? undefined : tickets.find((ticket) => !ticket.stopped && sameName(ticket.name, name));

const instant = (date: string, clock: string) =>
  date && clock ? instantAt(date, minuteOfClock(clock)).toISOString() : '';
type Period = Pick<BookingFormValues, 'date' | 'startTime' | 'endTime'>;
export const periodOf = ({ date, startTime, endTime }: Period) => ({
  startsAt: instant(date, startTime),
  endsAt: instant(date, endTime),
});

/** `suggested`: chỗ dùng khi chưa ai chọn. */
export const toBookingInput = (values: BookingFormValues, suggested: string[]) => ({
  ...periodOf(values),
  guestName: values.guestName,
  guestCount: toAmount(values.guestCount),
  seatRequest: values.seatRequest,
  note: values.note,
  ticketTypeId: values.ticketTypeId || null,
  total: toAmount(values.total),
  deposit: toAmount(values.deposit),
  seatIds: values.seatIds ?? suggested,
});

/** Ô trên màn hình ứng với một mục của dữ liệu gửi đi. */
export const fieldOf = (field: string, { date }: BookingFormValues): string => {
  if (field === 'startsAt') return date ? 'startTime' : 'date';
  return field === 'endsAt' ? 'endTime' : field;
};

export function bookingResolver(suggested: string[]): Resolver<BookingFormValues> {
  const check = requestResolver<BookingFormValues>(saveBookingSchema, (values) =>
    toBookingInput(values, suggested),
  );
  return async (values, context, options) => {
    const result = await check(values, context, options);
    const errors = Object.entries(result.errors).map(([field, error]) => [fieldOf(field, values), error]);
    return { ...result, errors: Object.fromEntries(errors) as FieldErrors<BookingFormValues> } as never;
  };
}

/** Lượt khác còn giữ chỗ chồng lên khung giờ này, theo chỗ. */
export function takenSeats(
  items: readonly BookingItem[],
  asked: Period,
  exceptId: string | undefined,
  now: number,
): ReadonlyMap<string, BookingItem> {
  const period = periodOf(asked);
  if (!period.startsAt || !period.endsAt) return new Map();
  return new Map(
    items
      .filter((item) => item.id !== exceptId && keepsSeats(item, now) && overlaps(item, period))
      .flatMap((item) => item.seats.map(({ id }) => [id, item] as const)),
  );
}

/** Lượt đã có của cùng khách, cùng giờ bắt đầu (BR-8). */
export const duplicateOf = (
  items: readonly BookingItem[],
  values: BookingFormValues,
  exceptId: string | undefined,
  now: number,
): BookingItem | undefined => {
  const { startsAt } = periodOf(values);
  return items.find(
    (item) =>
      item.id !== exceptId &&
      item.guestName !== null &&
      item.startsAt === startsAt &&
      sameName(item.guestName, values.guestName) &&
      keepsSeats(item, now),
  );
};

/** Giá của combo cho số khách này. */
export const priceOf = (ticket: TicketTypeItem, guestCount: string): number | undefined =>
  Number(guestCount) > 0 ? ticket.price * Number(guestCount) : undefined;

const autoEnd = (ticket: TicketTypeItem, { startTime }: BookingFormValues) =>
  startTime && clockOf(Math.min(minuteOfClock(startTime) + ticket.durationMinutes, CLOSING_MINUTE));
const autoTotal = (ticket: TicketTypeItem, { guestCount }: BookingFormValues) =>
  String(priceOf(ticket, guestCount) ?? '');

/**
 * Giờ kết thúc và tổng tiền theo combo (BR-11). Vừa chọn combo thì điền. Sau đó đổi giờ hoặc số khách thì chỉ điền lại ô
 * nào chưa ai sửa tay.
 */
export function followTicket(
  before: BookingFormValues,
  after: BookingFormValues,
  tickets: readonly TicketTypeItem[],
): Partial<Pick<BookingFormValues, 'endTime' | 'total'>> {
  const ticket = tickets.find(({ id }) => id === after.ticketTypeId);
  // Giờ bắt đầu dời qua giờ kết thúc cũ: để trống cho người nhập chọn lại.
  const endsTooSoon =
    after.endTime !== '' && after.startTime !== '' && !isEndClock(after.startTime)(after.endTime);
  if (!ticket) return endsTooSoon ? { endTime: '' } : {};
  const picked = before.ticketTypeId !== after.ticketTypeId;
  const untouched = (value: string, auto: string) => picked || value === '' || value === auto;
  return {
    ...((endsTooSoon || untouched(after.endTime, autoEnd(ticket, before))) && {
      endTime: autoEnd(ticket, after),
    }),
    ...(untouched(after.total, autoTotal(ticket, before)) && { total: autoTotal(ticket, after) }),
  };
}

/** Phút. */
const TIME_STEP = 15;
const CLOCKS = Array.from({ length: (CLOSING_MINUTE - OPENING_MINUTE) / TIME_STEP + 1 }, (_, index) =>
  clockOf(OPENING_MINUTE + index * TIME_STEP),
);
/** Các mốc 15 phút trong giờ mở cửa, thêm giờ đang có nếu lẻ ("14:10" trong tin nhắn). */
export function clockOptions(current: string, isAllowed: (clock: string) => boolean) {
  const clocks = CLOCKS.filter(isAllowed);
  if (current && !clocks.includes(current)) clocks.push(current);
  return clocks.sort().map((clock) => ({ value: clock, label: clock }));
}
export const isStartClock = (clock: string) => minuteOfClock(clock) < CLOSING_MINUTE;
export const isEndClock = (startTime: string) => (clock: string) =>
  minuteOfClock(clock) > (startTime ? minuteOfClock(startTime) : OPENING_MINUTE);
