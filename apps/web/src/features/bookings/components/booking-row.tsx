'use client';

import { type BookingItem, bookingStatus } from '@cafe/shared';
import { Armchair, MessageSquareText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFormat } from '@/lib/i18n/use-format';
import { cn } from '@/lib/utils';
import { clocksOf } from '../booking-form';
import { useBookingText } from '../hooks/use-booking-text';
import { BookingActions } from './booking-actions';
import { BookingStatusLabel } from './booking-status-label';

/** Ô nằm dưới tên khi dòng hẹp, thành một cột riêng khi đủ rộng. */
const CELL_CLASS = 'col-span-2 col-start-2 mt-0.5 @2xl:col-span-1 @2xl:row-start-1 @2xl:mt-0';

/**
 * Một lượt giữ: giờ, khách, chỗ, tiền, thao tác luôn ở cùng vị trí. Dòng đủ rộng thì xếp thành cột, hẹp thì xếp dọc. Nhấn
 * vào dòng để xem chi tiết, nhấn số chỗ để xem trên sơ đồ.
 */
export function BookingRow({
  booking,
  now,
  selected,
  showStatus,
  onOpen,
  onSelect,
  onEdit,
  onMove,
}: {
  booking: BookingItem;
  now: number;
  selected: boolean;
  /** Tắt khi tiêu đề nhóm đã nói đúng trạng thái đó. */
  showStatus: boolean;
  onOpen: () => void;
  onSelect: () => void;
  onEdit: () => void;
  onMove: () => void;
}) {
  const t = useTranslations('bookings');
  const { formatMoney } = useFormat();
  const { nameOf, seatsOf } = useBookingText();
  const { guestCount, seatRequest, note, ticketName, total, deposit, cancelReason } = booking;
  const { startTime, endTime } = clocksOf(booking);

  return (
    <li
      data-booking={booking.id}
      className={cn(
        '@container relative scroll-my-16 px-5 py-3 text-sm transition-colors max-md:px-4',
        selected ? 'bg-accent/50' : 'hover:bg-muted/40',
      )}
    >
      {selected && <span aria-hidden className="bg-primary absolute inset-y-0 left-0 w-1" />}
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-x-3 @2xl:grid-cols-[2.75rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_9.5rem_2rem] @2xl:items-center @2xl:gap-x-4">
        <p className="col-start-1 row-span-6 row-start-1 tabular-nums @2xl:row-span-1">
          <span className="block text-base leading-6 font-semibold">{startTime}</span>
          <span className="sr-only"> – </span>
          <span className="text-muted-foreground block">{endTime}</span>
        </p>
        <div className="contents @2xl:col-start-2 @2xl:row-start-1 @2xl:block">
          <p className="col-start-2 row-start-1 flex flex-wrap items-center gap-x-2.5 text-base leading-6">
            <button
              type="button"
              title={t('detail.open')}
              onClick={onOpen}
              className="after:focus-visible:ring-ring/50 cursor-pointer text-left font-semibold wrap-anywhere outline-none after:absolute after:inset-0 after:focus-visible:ring-3 after:focus-visible:ring-inset"
            >
              {nameOf(booking)}
            </button>
            {showStatus && <BookingStatusLabel status={bookingStatus(booking, now)} />}
          </p>
          {note && (
            <p className={cn(CELL_CLASS, 'order-2 flex gap-1.5 wrap-anywhere')}>
              <MessageSquareText className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="sr-only">{t('field.note')}: </span>
                {note}
              </span>
            </p>
          )}
          {cancelReason && (
            <p className={cn(CELL_CLASS, 'text-muted-foreground order-2 wrap-anywhere')}>
              {t('cancelledBecause', { reason: cancelReason })}
            </p>
          )}
        </div>
        <div
          className={cn(
            CELL_CLASS,
            'order-1 flex flex-wrap items-center gap-x-2 @2xl:col-start-3 @2xl:block',
          )}
        >
          <button
            type="button"
            aria-pressed={selected}
            title={t('showOnMap')}
            onClick={onSelect}
            className="text-primary focus-visible:ring-ring/50 relative inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-left font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 max-md:-my-2 max-md:min-h-10"
          >
            <Armchair className="size-4 shrink-0" aria-hidden />
            {seatsOf(booking)}
          </button>
          <p className="text-muted-foreground wrap-anywhere">
            {[t('guests', { count: guestCount }), seatRequest].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className={cn(CELL_CLASS, 'order-3 flex flex-wrap gap-x-2 @2xl:col-start-4 @2xl:block')}>
          {ticketName && <p>{ticketName}</p>}
          <p className="text-muted-foreground">
            {deposit > 0
              ? t('paid', { deposit: formatMoney(deposit), total: formatMoney(total) })
              : t('unpaid', { total: formatMoney(total) })}
          </p>
        </div>
        <BookingActions booking={booking} now={now} onEdit={onEdit} onMove={onMove} />
      </div>
    </li>
  );
}
