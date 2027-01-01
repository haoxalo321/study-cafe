'use client';

import {
  type BookingItem,
  bookingStatus,
  BookingStatus,
  businessDateOf,
  canDo,
  BookingAction,
  type FloorPlanData,
  heldUntil,
} from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { InfoList, InfoRow } from '@/components/common/info-list';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { timeOfDay } from '@/lib/format';
import { useRetainedValue } from '@/lib/hooks/use-retained-value';
import { useFormat } from '@/lib/i18n/use-format';
import { useBookingText } from '../hooks/use-booking-text';
import { BookingActions } from './booking-actions';
import { BookingStatusLabel } from './booking-status-label';

interface DetailProps {
  now: number;
  plan: FloorPlanData;
  onClose: () => void;
  onShowOnMap: (id: string) => void;
  onEdit: (booking: BookingItem) => void;
  onMove: (booking: BookingItem) => void;
}

/** Toàn bộ thông tin của một lượt giữ và các việc làm được với lượt đó (spec 07 §6). */
export function BookingDetailDialog({
  booking: open,
  onClose,
  ...props
}: DetailProps & { booking: BookingItem | undefined }) {
  // Nội dung còn nguyên trong lúc hộp đang đóng dần.
  const booking = useRetainedValue(open);
  return (
    <Dialog open={!!open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        {booking && <BookingDetail {...props} booking={booking} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function BookingDetail({
  booking,
  now,
  plan,
  onClose,
  onShowOnMap,
  onEdit,
  onMove,
}: DetailProps & { booking: BookingItem }) {
  const t = useTranslations('bookings');
  const { formatDateTime, formatMoney, formatWeekdayDate } = useFormat();
  const { nameOf, periodOf, seatsOf } = useBookingText();
  const { total, deposit } = booking;
  const status = bookingStatus(booking, now);
  const zoneOf = new Map(plan.seats.map(({ id, zoneId }) => [id, zoneId]));
  const zoneIds = new Set(booking.seats.map(({ id }) => zoneOf.get(id)));
  const zones = plan.zones.filter(({ id }) => zoneIds.has(id)).map(({ name }) => name);

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg leading-snug font-semibold wrap-anywhere">
          {nameOf(booking)}
        </DialogTitle>
        <BookingStatusLabel status={status} />
      </DialogHeader>
      <InfoList columns="pair">
        <InfoRow label={t('detail.period')}>
          <span className="font-semibold tabular-nums">{periodOf(booking)}</span>
          <span className="block">{formatWeekdayDate(businessDateOf(Date.parse(booking.startsAt)))}</span>
        </InfoRow>
        <InfoRow label={t('field.seats')}>
          <span className="font-semibold">{seatsOf(booking)}</span>
          <span className="block">{zones.join(', ')}</span>
          <Button
            variant="link"
            className="h-auto p-0 max-md:min-h-10"
            onClick={() => {
              onClose();
              onShowOnMap(booking.id);
            }}
          >
            {t('showOnMap')}
          </Button>
        </InfoRow>
        <InfoRow label={t('field.guestCount')}>{t('guests', { count: booking.guestCount })}</InfoRow>
        <InfoRow label={t('field.seatRequest')}>{booking.seatRequest}</InfoRow>
        <InfoRow label={t('field.note')} optional wide>
          {booking.note}
        </InfoRow>
        <InfoRow label={t('field.ticketName')}>{booking.ticketName}</InfoRow>
        <InfoRow label={t('field.total')}>{formatMoney(total)}</InfoRow>
        <InfoRow label={t('field.deposit')}>{formatMoney(deposit)}</InfoRow>
        <InfoRow label={t('detail.remaining')}>
          <span className="font-semibold">{formatMoney(total - deposit)}</span>
        </InfoRow>
        {/* Khách còn chờ được thì mới có hạn chờ. */}
        {canDo(BookingAction.CANCEL, booking, now) && (
          <InfoRow label={t('detail.heldUntil')}>{timeOfDay(heldUntil(booking))}</InfoRow>
        )}
        {booking.arrivedAt && (
          <InfoRow label={t('detail.arrivedAt')}>{formatDateTime(booking.arrivedAt)}</InfoRow>
        )}
        {status === BookingStatus.CANCELLED && (
          <InfoRow label={t('detail.cancelledAt')}>{formatDateTime(booking.closedAt)}</InfoRow>
        )}
        <InfoRow label={t('detail.createdAt')}>{formatDateTime(booking.createdAt)}</InfoRow>
        <InfoRow label={t('cancel.reason')} optional wide>
          {booking.cancelReason}
        </InfoRow>
      </InfoList>
      <DialogFooter className="mt-2" showCancelButton={false}>
        <BookingActions
          inDialog
          booking={booking}
          now={now}
          onEdit={() => onEdit(booking)}
          onMove={() => onMove(booking)}
        />
      </DialogFooter>
    </>
  );
}
