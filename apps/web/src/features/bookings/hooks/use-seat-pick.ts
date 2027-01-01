import { type BookingItem, type FloorPlanData, type SeatSuggestion, suggestSeats } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { type BookingFormValues, clocksOf, takenSeats } from '../booking-form';

const sameSeats = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export interface SeatPick {
  /** Chỗ sẽ lưu: nhân viên chọn, hoặc hệ thống gợi ý khi chưa ai chọn. */
  seatIds: string[];
  numbers: number[];
  /** Lượt khác đang giữ chỗ trong khung giờ này, theo chỗ. */
  taken: ReadonlyMap<string, BookingItem>;
  suggestion: SeatSuggestion | null;
  /** Đang dùng chỗ hệ thống gợi ý, chưa ai chọn. */
  isSuggested: boolean;
  /** Có gợi ý khác với các chỗ đã chọn. */
  hasOtherSuggestion: boolean;
  /** Đã đủ giờ và số khách để gợi ý. */
  isReady: boolean;
  /** Tổng sức chứa của các chỗ đã chọn. */
  room: number;
  /** Câu báo chỗ đã chọn bị vướng giờ. */
  conflict: string | undefined;
  toggle: (seatId: string) => void;
}

/** Chọn chỗ cho một lượt: gợi ý theo nội dung biểu mẫu, hoặc nhấn trên sơ đồ (spec 07 BR-4). */
export function useSeatPick({
  plan,
  items,
  values,
  booking,
  now,
  onPick,
}: {
  plan: FloorPlanData;
  /** Lượt trong ngày của biểu mẫu. Chưa tải xong thì trống. */
  items: readonly BookingItem[] | undefined;
  values: BookingFormValues;
  /** Lượt đang sửa: chỗ của chính nó không tính là đã giữ. */
  booking: BookingItem | undefined;
  now: number;
  onPick: (seatIds: string[]) => void;
}): SeatPick {
  const t = useTranslations('bookings.pick');
  const { date, startTime, endTime, guestCount, seatRequest, note } = values;
  const taken = useMemo(
    () => takenSeats(items ?? [], { date, startTime, endTime }, booking?.id, now),
    [items, date, startTime, endTime, booking?.id, now],
  );
  const guests = Number(guestCount);
  const isReady = items !== undefined && date !== '' && startTime !== '' && endTime !== '' && guests > 0;
  const suggestion = useMemo(
    () =>
      isReady ? suggestSeats(plan, new Set(taken.keys()), { guestCount: guests, seatRequest, note }) : null,
    [isReady, plan, taken, guests, seatRequest, note],
  );

  const seatIds = values.seatIds ?? suggestion?.seatIds ?? [];
  const chosen = plan.seats.filter(({ id }) => seatIds.includes(id));
  const takenText = (number: number, by: BookingItem) => {
    const clocks = clocksOf(by);
    return t('taken', { number, from: clocks.startTime, to: clocks.endTime });
  };
  const blocked = chosen.find(({ id }) => taken.has(id));

  function toggle(seatId: string) {
    const seat = plan.seats.find(({ id }) => id === seatId);
    if (!seat) return;
    if (seatIds.includes(seatId)) {
      onPick(seatIds.filter((id) => id !== seatId));
      return;
    }
    const by = taken.get(seatId);
    if (by || seat.pauseReason !== null) {
      toast.error(by ? takenText(seat.number, by) : t('paused', { number: seat.number }));
      return;
    }
    // Lần chọn đầu tiên thay cho chỗ gợi ý hoặc chỗ cũ, các lần sau thêm vào.
    const untouched =
      values.seatIds === null ||
      (!!booking &&
        sameSeats(
          seatIds,
          booking.seats.map(({ id }) => id),
        ));
    onPick(untouched ? [seatId] : [...seatIds, seatId]);
  }

  return {
    seatIds,
    numbers: chosen.map(({ number }) => number),
    taken,
    suggestion,
    isSuggested: values.seatIds === null && suggestion !== null,
    hasOtherSuggestion: suggestion !== null && !sameSeats(seatIds, suggestion.seatIds),
    isReady,
    room: chosen.reduce(
      (sum, { seatTypeId }) => sum + (plan.seatTypes.find(({ id }) => id === seatTypeId)?.capacity ?? 0),
      0,
    ),
    conflict: blocked && takenText(blocked.number, taken.get(blocked.id)!),
    toggle,
  };
}
