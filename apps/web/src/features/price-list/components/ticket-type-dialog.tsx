'use client';

import {
  createTicketTypeSchema,
  TICKET_DRINKS_MAX,
  TICKET_MINUTES_MAX,
  TICKET_MINUTES_MIN,
  type TicketTypeItem,
} from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { SelectField, TextField } from '@/components/common/form-field';
import { MoneyField, toAmount } from '@/components/common/money-field';
import { ticketTypesApi } from '../api/price-list.api';
import { useDurationText } from '../hooks/use-duration-text';
import { type PriceDialogProps, PriceFormDialog } from './price-form-dialog';

const STEP = 30;
const DURATIONS = Array.from(
  { length: (TICKET_MINUTES_MAX - TICKET_MINUTES_MIN) / STEP + 1 },
  (_, index) => TICKET_MINUTES_MIN + index * STEP,
);
/** Combo phổ biến của quán: 4 giờ kèm 1 nước. */
const DEFAULT_MINUTES = 240;
const DEFAULT_DRINKS = 1;
const DRINKS = Array.from({ length: TICKET_DRINKS_MAX + 1 }, (_, count) => count);

interface FormValues {
  name: string;
  description: string;
  price: string;
  durationMinutes: string;
  drinkCount: string;
}

const EMPTY: FormValues = {
  name: '',
  description: '',
  price: '',
  durationMinutes: String(DEFAULT_MINUTES),
  drinkCount: String(DEFAULT_DRINKS),
};

const toForm = (item: TicketTypeItem): FormValues => ({
  name: item.name,
  description: item.description ?? '',
  price: String(item.price),
  durationMinutes: String(item.durationMinutes),
  drinkCount: String(item.drinkCount),
});

const toInput = ({ name, description, price, durationMinutes, drinkCount }: FormValues) => ({
  name,
  description: description.trim() || null,
  price: toAmount(price),
  durationMinutes: Number(durationMinutes),
  drinkCount: Number(drinkCount),
});

export function TicketTypeDialog(props: PriceDialogProps<TicketTypeItem>) {
  const t = useTranslations('price-list');
  const durationText = useDurationText();
  const { item } = props;
  // Combo có thời gian lẻ thì vẫn phải thấy đúng thời gian đang lưu.
  const durations =
    item && !DURATIONS.includes(item.durationMinutes) ? [item.durationMinutes, ...DURATIONS] : DURATIONS;

  return (
    <PriceFormDialog
      {...props}
      title={t(item ? 'ticketType.edit' : 'ticketType.add')}
      values={item ? toForm(item) : EMPTY}
      schema={createTicketTypeSchema}
      toInput={toInput}
      api={ticketTypesApi}
    >
      {(form) => (
        <>
          <TextField form={form} name="name" label={t('field.ticketType')} autoComplete="off" />
          <MoneyField form={form} name="price" label={t('field.price')} />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <SelectField
              form={form}
              name="durationMinutes"
              label={t('field.duration')}
              options={durations.map((minutes) => ({ value: String(minutes), label: durationText(minutes) }))}
            />
            <SelectField
              form={form}
              name="drinkCount"
              label={t('field.drinks')}
              options={DRINKS.map((count) => ({ value: String(count), label: t('drinks', { count }) }))}
            />
          </div>
          <TextField
            form={form}
            name="description"
            label={t('field.description')}
            optional
            placeholder={t('field.descriptionExample')}
            autoComplete="off"
          />
        </>
      )}
    </PriceFormDialog>
  );
}
