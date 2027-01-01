import {
  type BookingItem,
  type FloorPlanData,
  type ReadMessageResult,
  type SaveBookingInput,
  type TicketTypeItem,
} from '@cafe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { type Path, useForm, type UseFormSetError, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiRequestError } from '@/lib/api/api-error';
import { applyApiError } from '@/lib/api/use-form-error';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { bookingKeys, bookingsApi } from '../api/bookings.api';
import {
  type BookingFormValues,
  bookingResolver,
  bookingToForm,
  emptyBooking,
  fieldOf,
  followTicket,
  messageToForm,
  toBookingInput,
} from '../booking-form';
import { useBookingDay } from './use-booking-day';
import { useSeatPick } from './use-seat-pick';

/** Đổi ô nào thì giờ kết thúc và tổng tiền tính lại theo combo. */
const FOLLOWED: readonly string[] = [
  'ticketTypeId',
  'startTime',
  'guestCount',
] satisfies Path<BookingFormValues>[];

/** Biểu mẫu thêm hoặc sửa một lượt: nội dung, chỗ gợi ý, lưu. */
export function useBookingForm({
  booking: opened,
  date,
  plan,
  tickets,
  onSaved,
}: {
  /** Trống = thêm lượt mới. */
  booking: BookingItem | undefined;
  date: string;
  plan: FloorPlanData;
  tickets: readonly TicketTypeItem[];
  onSaved: (saved: { id: string; date: string }) => void;
}) {
  const t = useTranslations('bookings');
  const client = useQueryClient();
  // Giữ bản lúc mở: danh sách tự cập nhật trong lúc sửa không được làm mất cảnh báo "người khác vừa sửa" (BR-9).
  const [booking, setBooking] = useState(opened);
  const form = useForm<BookingFormValues>({
    defaultValues: opened ? bookingToForm(opened) : emptyBooking(date),
    resolver: (...args) => bookingResolver(pick.suggestion?.seatIds ?? [])(...args),
  });
  const values = useWatch({ control: form.control }) as BookingFormValues;
  const day = useBookingDay(values.date);
  const pick = useSeatPick({
    plan,
    items: day.data?.items,
    values,
    booking,
    now: day.now,
    onPick: (seatIds) => form.setValue('seatIds', seatIds, { shouldDirty: true }),
  });

  useEffect(() => {
    let before = form.getValues();
    return form.subscribe({
      formState: { values: true },
      callback: ({ name }) => {
        const after = form.getValues();
        const follows = name !== undefined && FOLLOWED.includes(name);
        const changes = follows ? followTicket(before, after, tickets) : {};
        before = { ...after, ...changes };
        for (const [field, value] of Object.entries(changes))
          if (after[field as keyof typeof changes] !== value)
            form.setValue(field as keyof typeof changes, value, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            });
      },
    });
  }, [form, tickets]);

  const save = useToastMutation({
    mutationFn: async (input: SaveBookingInput) => {
      if (!booking) return (await bookingsApi.create(input)).id;
      await bookingsApi.update(booking, input);
      return booking.id;
    },
    successMessage: t('done.saved'),
    invalidate: [bookingKeys.all],
    handleError: false,
  });

  async function submit(entered: BookingFormValues) {
    // `bookingResolver` vừa kiểm đúng nội dung này bằng schema của API.
    const input = toBookingInput(entered, pick.suggestion?.seatIds ?? []) as SaveBookingInput;
    try {
      onSaved({ id: await save.mutateAsync(input), date: entered.date });
    } catch (error) {
      if (!(error instanceof ApiRequestError)) {
        toast.error(t('form.notSaved'));
        return;
      }
      const setError: UseFormSetError<SaveBookingInput> = (field, problem) =>
        form.setError(fieldOf(field, entered) as Path<BookingFormValues>, problem);
      applyApiError(error, setError, Object.keys(input) as (keyof SaveBookingInput)[]);
      // Chỗ vừa bị người khác giữ: lấy lại danh sách để sơ đồ và gợi ý đúng với hiện tại.
      void client.invalidateQueries({ queryKey: bookingKeys.all });
    }
  }

  return {
    form,
    values,
    booking,
    day,
    pick,
    submit: form.handleSubmit(submit),
    applySuggestion: () => form.setValue('seatIds', null, { shouldDirty: true }),
    fillFromMessage: (result: ReadMessageResult) =>
      form.reset(messageToForm(result, tickets), { keepDefaultValues: true }),
    /** Người khác vừa sửa: nạp bản mới. Trả false khi lượt không còn trong các ngày đã tải. */
    reload: (): boolean => {
      const fresh = client
        .getQueriesData<{ items: BookingItem[] }>({ queryKey: bookingKeys.all })
        .flatMap(([, data]) => data?.items ?? [])
        .find(({ id }) => id === booking?.id);
      if (!fresh) return false;
      setBooking(fresh);
      form.reset(bookingToForm(fresh));
      return true;
    },
  };
}
export type BookingForm = ReturnType<typeof useBookingForm>;
