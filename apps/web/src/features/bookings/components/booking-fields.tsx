'use client';

import type { TicketTypeItem } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { FormFieldShell, invalidProps, SelectField, TextField } from '@/components/common/form-field';
import { MoneyField } from '@/components/common/money-field';
import { Notice } from '@/components/common/notice';
import { Input } from '@/components/ui/input';
import { useFormat } from '@/lib/i18n/use-format';
import { clockOptions, duplicateOf, isEndClock, isStartClock, priceOf } from '../booking-form';
import type { BookingForm } from '../hooks/use-booking-form';

/** Các ô của một lượt, dùng chung cho nhập từ tin nhắn, nhập thủ công và sửa. */
export function BookingFields({
  form: { form, values, booking, day },
  tickets,
  messageTotal,
}: {
  form: BookingForm;
  tickets: readonly TicketTypeItem[];
  /** Tổng tiền ghi trong tin nhắn. */
  messageTotal: number | undefined;
}) {
  const t = useTranslations('bookings');
  const { formatMoney } = useFormat();
  const { startTime, endTime, ticketTypeId, guestCount, total, guestName } = values;

  const ticketOptions = tickets
    .filter(({ id, stopped }) => !stopped || id === ticketTypeId)
    .map(({ id, name, price }) => ({ value: id, label: name, detail: formatMoney(price) }));
  // Nhân viên không nhận combo đã ngừng bán: lấy tên đã chép trong lượt đang sửa.
  if (booking?.ticketTypeId && !tickets.some(({ id }) => id === booking.ticketTypeId))
    ticketOptions.push({ value: booking.ticketTypeId, label: booking.ticketName ?? '', detail: '' });

  const ticket = tickets.find(({ id }) => id === ticketTypeId);
  const price = ticket && priceOf(ticket, guestCount);
  const differs = price !== undefined && total !== '' && Number(total) !== price;
  const fromMessage = messageTotal !== undefined && Number(total) === messageTotal;
  const duplicate = duplicateOf(day.data?.items ?? [], values, booking?.id, day.now);

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      <div className="col-span-full">
        <TextField form={form} name="guestName" label={t('field.guestName')} autoComplete="off" />
      </div>

      <TextField form={form} name="date" type="date" label={t('field.date')} />
      <FormFieldShell form={form} name="guestCount" label={t('field.guestCount')}>
        {(id) => (
          <Input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            {...invalidProps(form, 'guestCount', id)}
            {...form.register('guestCount')}
          />
        )}
      </FormFieldShell>

      <SelectField
        form={form}
        name="startTime"
        label={t('field.startTime')}
        placeholder={t('form.pickTime')}
        options={clockOptions(startTime, isStartClock)}
      />

      <SelectField
        form={form}
        name="endTime"
        label={t('field.endTime')}
        placeholder={t('form.pickTime')}
        options={clockOptions(endTime, isEndClock(startTime))}
      />

      {duplicate && (
        <Notice className="col-span-full">
          {t('form.duplicate', { name: guestName.trim(), time: startTime })}
        </Notice>
      )}
      <div className="col-span-full">
        <SelectField
          form={form}
          name="ticketTypeId"
          label={t('field.ticketName')}
          optional
          allLabel={t('form.noTicket')}
          options={ticketOptions}
        />
      </div>

      <MoneyField
        form={form}
        name="total"
        label={t('field.total')}
        hint={differs && !fromMessage && t('form.priceIs', { price: formatMoney(price) })}
      />

      <MoneyField form={form} name="deposit" label={t('field.deposit')} />

      {differs && fromMessage && (
        <Notice className="col-span-full">
          {t('form.priceDiffers', { total: formatMoney(messageTotal), price: formatMoney(price) })}
        </Notice>
      )}
      <div className="col-span-full">
        <TextField
          form={form}
          name="seatRequest"
          label={t('field.seatRequest')}
          optional
          placeholder={t('form.seatRequestExample')}
          autoComplete="off"
        />
      </div>
      <div className="col-span-full">
        <TextField
          form={form}
          name="note"
          label={t('field.note')}
          optional
          placeholder={t('form.noteExample')}
          autoComplete="off"
        />
      </div>
    </div>
  );
}
