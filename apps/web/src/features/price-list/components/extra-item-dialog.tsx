'use client';

import { createExtraItemSchema, type ExtraItemRow } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { TextField } from '@/components/common/form-field';
import { MoneyField, toAmount } from '@/components/common/money-field';
import { extraItemsApi } from '../api/price-list.api';
import { type PriceDialogProps, PriceFormDialog } from './price-form-dialog';

interface FormValues {
  name: string;
  price: string;
}

const EMPTY: FormValues = { name: '', price: '' };
const toForm = ({ name, price }: ExtraItemRow): FormValues => ({ name, price: String(price) });
const toInput = ({ name, price }: FormValues) => ({ name, price: toAmount(price) });

export function ExtraItemDialog(props: PriceDialogProps<ExtraItemRow>) {
  const t = useTranslations('price-list');
  const { item } = props;
  return (
    <PriceFormDialog
      {...props}
      title={t(item ? 'extraItem.edit' : 'extraItem.add')}
      values={item ? toForm(item) : EMPTY}
      schema={createExtraItemSchema}
      toInput={toInput}
      api={extraItemsApi}
    >
      {(form) => (
        <>
          <TextField form={form} name="name" label={t('field.extraItem')} autoComplete="off" />
          <MoneyField form={form} name="price" label={t('field.price')} />
        </>
      )}
    </PriceFormDialog>
  );
}
