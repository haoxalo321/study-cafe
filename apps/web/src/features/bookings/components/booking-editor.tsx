'use client';

import {
  type BookingItem,
  businessDateOf,
  type FloorPlanData,
  type ReadMessageResult,
  sampleBookingMessage,
  type TicketTypeItem,
} from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { StaleFormNotice } from '@/components/common/stale-version-notice';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { askDiscard } from '@/lib/ask-discard';
import { useBeforeUnload } from '@/lib/hooks/use-before-unload';
import { cn } from '@/lib/utils';
import { ticketNamed } from '../booking-form';
import { useBookingForm } from '../hooks/use-booking-form';
import { useBookingText } from '../hooks/use-booking-text';
import { BookingFields } from './booking-fields';
import { MessageField } from './message-field';
import { SeatPickMap } from './seat-pick-map';
import { SeatPickSummary } from './seat-pick-summary';
import { MapColumn, WORKSPACE_CLASS } from './workspace';

const Source = { MESSAGE: 'message', MANUAL: 'manual' } as const;
type Source = (typeof Source)[keyof typeof Source];

/** Thêm, sửa hoặc đổi chỗ một lượt (spec 07 §6). Sơ đồ bên cạnh để chọn chỗ. */
export function BookingEditor({
  title,
  booking: opened,
  seatsOnly = false,
  date,
  plan,
  tickets,
  onSaved,
  onClose,
}: {
  title: string;
  /** Trống = thêm lượt mới. */
  booking?: BookingItem;
  /** Chỉ đổi chỗ, giữ nguyên các nội dung khác (BR-12). */
  seatsOnly?: boolean;
  date: string;
  plan: FloorPlanData;
  tickets: readonly TicketTypeItem[];
  onSaved: (saved: { id: string; date: string }) => void;
  onClose: () => void;
}) {
  const t = useTranslations('bookings');
  const tCommon = useTranslations('common');
  const text = useBookingText();
  const editor = useBookingForm({ booking: opened, date, plan, tickets, onSaved });
  const { form, values, booking, pick } = editor;
  const [source, setSource] = useState<Source>(opened ? Source.MANUAL : Source.MESSAGE);
  const [message, setMessage] = useState('');
  const [reading, setReading] = useState<ReadMessageResult>();

  const { isDirty, isSubmitting, isSubmitSuccessful } = form.formState;
  const isUnsaved = (isDirty || message.trim() !== '') && !isSubmitSuccessful;
  useBeforeUnload(isUnsaved);
  const close = async () => {
    if (!isUnsaved || (await askDiscard())) onClose();
  };

  const isRead = reading?.problem === null;
  const hasFields = source === Source.MANUAL || isRead;
  const ticketName = reading?.values.ticketName;

  const fields = (
    <BookingFields
      form={editor}
      tickets={tickets}
      messageTotal={source === Source.MESSAGE ? reading?.values.total : undefined}
    />
  );

  return (
    <form
      noValidate
      aria-label={title}
      onSubmit={(event) => void editor.submit(event)}
      className={cn('max-xl:flex max-xl:flex-col max-xl:gap-4', WORKSPACE_CLASS)}
    >
      {/* Màn hẹp: nội dung, sơ đồ, rồi nút lưu luôn nằm ở cuối màn hình. */}
      <div className="xl:bg-card max-xl:contents xl:rounded-xl xl:border xl:shadow-xs">
        <div className="max-xl:bg-card space-y-4 p-4 max-xl:rounded-xl max-xl:border max-xl:shadow-xs sm:p-5">
          {booking && seatsOnly ? (
            <p className="text-muted-foreground tabular-nums">
              {[
                text.periodOf(booking),
                t('guests', { count: booking.guestCount }),
                booking.seatRequest,
                booking.note,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : booking ? (
            fields
          ) : (
            <Tabs value={source} onValueChange={(next) => setSource(next as Source)} className="gap-4">
              <TabsList className="w-full max-md:h-11!">
                <TabsTrigger value={Source.MESSAGE}>{t('tab.message')}</TabsTrigger>
                <TabsTrigger value={Source.MANUAL}>{t('tab.manual')}</TabsTrigger>
              </TabsList>
              <TabsContent value={source} className="space-y-4">
                {source === Source.MESSAGE && (
                  <MessageField
                    today={businessDateOf(editor.day.now)}
                    value={message}
                    result={reading}
                    ticketMissing={ticketName !== undefined && !ticketNamed(ticketName, tickets)}
                    sample={sampleBookingMessage(
                      businessDateOf(editor.day.now),
                      tickets.find(({ stopped }) => !stopped),
                    )}
                    onChange={(next, result) => {
                      setMessage(next);
                      setReading(result);
                      if (result && !result.problem) editor.fillFromMessage(result);
                    }}
                  />
                )}
                {hasFields && fields}
              </TabsContent>
            </Tabs>
          )}
          {hasFields && (
            <SeatPickSummary
              pick={pick}
              guestCount={Number(values.guestCount)}
              error={form.formState.errors.seatIds?.message}
              onApplySuggestion={editor.applySuggestion}
            />
          )}
          <StaleFormNotice form={form} onReloaded={() => editor.reload() || onClose()} />
        </div>
        <div className="bg-card sticky bottom-0 z-10 flex justify-end gap-2 border-t p-3 max-xl:order-last max-xl:-mx-4 max-xl:px-4 max-md:*:h-11 max-md:*:flex-1 xl:rounded-b-xl">
          <Button type="button" variant="outline" onClick={() => void close()}>
            {tCommon('cancel')}
          </Button>
          <Button type="submit" disabled={isSubmitting || !hasFields}>
            {isSubmitting ? tCommon('saving') : t('form.save')}
          </Button>
        </div>
      </div>
      <MapColumn>
        <SeatPickMap plan={plan} pick={pick} />
      </MapColumn>
    </form>
  );
}
