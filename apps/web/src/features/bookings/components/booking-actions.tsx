'use client';

import {
  BookingAction,
  type BookingDay,
  type BookingItem,
  bookingStatus,
  businessDateOf,
  canDo,
  cancelBookingSchema,
  type CancelBookingInput,
  Permission,
  writeBookingMessage,
} from '@cafe/shared';
import { Armchair, CircleX, Copy, Pencil, Undo2, UserCheck, UserX } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ConfirmAction } from '@/components/common/confirm-action';
import { FormDialog } from '@/components/common/form-dialog';
import { TextField } from '@/components/common/form-field';
import { RowActionsMenu } from '@/components/common/row-actions';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/lib/auth/current-user-context';
import { cn } from '@/lib/utils';
import { copyText } from '@/lib/clipboard';
import { useMenuDialog } from '@/lib/hooks/use-menu-dialog';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { bookingKeys, bookingsApi } from '../api/bookings.api';
import { clocksOf } from '../booking-form';
import { EXPECTED_STATUSES } from '../booking-look';
import { useBookingText } from '../hooks/use-booking-text';

const Dialog = { ARRIVE: 'arrive', CANCEL: 'cancel', NO_SHOW: 'noShow' } as const;
type Dialog = (typeof Dialog)[keyof typeof Dialog];

/** Thông báo có nút Hoàn tác ở lại lâu hơn để kịp đọc và nhấn. */
const UNDO_MS = 10_000;
/** Nằm trên lớp nhấn chọn cả dòng. Dòng hẹp: dưới cùng, đủ rộng: cột riêng bên phải. */
const BUTTON_CLASS =
  'relative order-4 col-start-2 mt-2 justify-self-start max-md:h-10 @2xl:col-start-5 @2xl:row-start-1 @2xl:mt-0 @2xl:justify-self-end';
const NO_REASON = { reason: '' };

const messageOf = (booking: BookingItem, guestName: string) =>
  writeBookingMessage({
    ...clocksOf(booking),
    guestName,
    guestCount: booking.guestCount,
    seatRequest: booking.seatRequest ?? '',
    total: booking.total,
    deposit: booking.deposit,
    ticketName: booking.ticketName ?? '',
    note: booking.note ?? '',
  });

/**
 * Một nút chính ("Đánh dấu đã đến" hoặc "Hoàn tác") và menu ⋯, chỉ gồm những việc làm được lúc này. Là hai ô cuối của
 * dòng. `inDialog`: nằm ở chân hộp chi tiết, đủ chỗ nên có thêm nút "Sửa".
 */
export function BookingActions({
  booking,
  now,
  inDialog = false,
  onEdit,
  onMove,
}: {
  booking: BookingItem;
  now: number;
  inDialog?: boolean;
  onEdit: () => void;
  onMove: () => void;
}) {
  const t = useTranslations('bookings');
  const { nameOf, periodOf, seatsOf } = useBookingText();
  const canUpdate = usePermission(Permission.BOOKING_UPDATE);
  const { openDialog, dialogProps } = useMenuDialog<Dialog>();
  const invalidate = [bookingKeys.all];
  const client = useQueryClient();
  const reopen = useToastMutation<BookingItem>({
    mutationFn: bookingsApi.reopen,
    successMessage: t('done.reopened'),
    invalidate,
  });
  /** Bản mới nhất đã tải về, để hoàn tác đúng phiên bản vừa lưu. */
  const latest = () =>
    client
      .getQueryData<BookingDay>(bookingKeys.day(businessDateOf(Date.parse(booking.startsAt))))
      ?.items.find(({ id }) => id === booking.id) ?? booking;
  const arrive = useToastMutation<void>({
    mutationFn: () => bookingsApi.arrive(booking),
    invalidate,
    // Lượt vừa chuyển vào nhóm đang gập: nhấn nhầm thì hoàn tác ngay ở thông báo.
    onSuccess: () =>
      toast.success(t('done.arrived'), {
        duration: UNDO_MS,
        action: { label: t('action.reopen'), onClick: () => reopen.mutate(latest()) },
      }),
  });
  const markNoShow = useToastMutation<void>({
    mutationFn: () => bookingsApi.markNoShow(booking),
    successMessage: t('done.noShow'),
    invalidate,
  });
  const can = (action: BookingAction) => canUpdate && canDo(action, booking, now);
  const { guestName } = booking;
  const name = nameOf(booking);
  const isExpected = EXPECTED_STATUSES.includes(bookingStatus(booking, now));

  /** Dòng hẹp: khách chưa đến giờ thì việc này nằm trong menu ⋯, nhường chỗ cho lượt khác. */
  const arriveInMenu = !inDialog && !isExpected;
  const buttonSize = inDialog ? 'default' : 'sm';
  const buttonClass = inDialog ? undefined : BUTTON_CLASS;

  const primary = can(BookingAction.REOPEN) ? (
    <Button
      size={buttonSize}
      className={buttonClass}
      variant="outline"
      disabled={reopen.isPending}
      onClick={() => reopen.mutate(booking)}
    >
      <Undo2 aria-hidden />
      {t('action.reopen')}
    </Button>
  ) : (
    can(BookingAction.ARRIVE) && (
      <Button
        size={buttonSize}
        className={cn(buttonClass, arriveInMenu && 'hidden @2xl:inline-flex')}
        variant={arriveInMenu ? 'outline' : 'default'}
        onClick={() => openDialog(Dialog.ARRIVE)}
      >
        <UserCheck aria-hidden />
        {t('action.arrive')}
      </Button>
    )
  );
  const menu = (
    <RowActionsMenu
      header={inDialog}
      label={t('action.menu', { name })}
      actions={[
        arriveInMenu &&
          can(BookingAction.ARRIVE) && {
            label: t('action.arrive'),
            icon: UserCheck,
            onSelect: () => openDialog(Dialog.ARRIVE),
            confirms: true,
          },
        !inDialog && can(BookingAction.EDIT) && { label: t('action.edit'), icon: Pencil, onSelect: onEdit },
        can(BookingAction.EDIT) && { label: t('action.move'), icon: Armchair, onSelect: onMove },
        guestName !== null && {
          label: t('action.copy'),
          icon: Copy,
          onSelect: () => void copyText(messageOf(booking, guestName), t('done.copied')),
        },
        can(BookingAction.NO_SHOW) && {
          label: t('action.noShow'),
          icon: UserX,
          onSelect: () => openDialog(Dialog.NO_SHOW),
          confirms: true,
          destructive: true,
        },
        can(BookingAction.CANCEL) && {
          label: t('action.cancel'),
          icon: CircleX,
          onSelect: () => openDialog(Dialog.CANCEL),
          confirms: true,
          destructive: true,
        },
      ]}
    />
  );

  return (
    <>
      {inDialog ? (
        <>
          <div className="grow-0!">{menu}</div>
          {can(BookingAction.EDIT) && (
            <Button variant="outline" onClick={onEdit}>
              <Pencil aria-hidden />
              {t('action.edit')}
            </Button>
          )}
          {primary}
        </>
      ) : (
        <>
          {primary}
          <div className="relative col-start-3 row-start-1 -my-1 -mr-2 @2xl:col-start-6 @2xl:my-0">
            {menu}
          </div>
        </>
      )}
      <ConfirmAction
        {...dialogProps(Dialog.ARRIVE)}
        title={t('arrive.title', { name })}
        description={t('arrive.description', { period: periodOf(booking), seats: seatsOf(booking) })}
        confirmLabel={t('action.arrive')}
        onConfirm={() => arrive.mutateAsync()}
      />
      <ConfirmAction
        {...dialogProps(Dialog.NO_SHOW)}
        title={t('noShow.title', { name })}
        description={t('noShow.description', { seats: seatsOf(booking) })}
        confirmLabel={t('action.noShow')}
        destructive
        onConfirm={() => markNoShow.mutateAsync()}
      />
      <FormDialog
        {...dialogProps(Dialog.CANCEL)}
        title={t('cancel.title', { name })}
        values={NO_REASON}
        schema={cancelBookingSchema}
        save={(input: CancelBookingInput) => bookingsApi.cancel(booking, input)}
        invalidate={invalidate}
        successMessage={t('done.cancelled')}
        submitLabel={t('action.cancel')}
      >
        {(form) => (
          <TextField form={form} name="reason" label={t('cancel.reason')} optional autoComplete="off" />
        )}
      </FormDialog>
    </>
  );
}
