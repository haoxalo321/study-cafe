'use client';

import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import type { FieldValues } from 'react-hook-form';
import { type DialogControl, FormDialog } from '@/components/common/form-dialog';
import { type PriceApi, priceListKeys } from '../api/price-list.api';

export interface PriceDialogProps<TItem> extends DialogControl {
  /** Bỏ trống = thêm mới. */
  item?: TItem;
}

/** Hộp thêm và sửa một mục của bảng giá (spec 03 BR-7). */
export function PriceFormDialog<TForm extends FieldValues, TInput extends object>({
  item,
  api,
  ...dialog
}: PriceDialogProps<{ id: string; version: string }> & {
  api: Pick<PriceApi<unknown, TInput>, 'create' | 'update'>;
} & Omit<ComponentProps<typeof FormDialog<TForm, TInput>>, 'save' | 'invalidate' | 'successMessage'>) {
  const t = useTranslations('price-list');
  return (
    <FormDialog<TForm, TInput>
      {...dialog}
      save={(input) => (item ? api.update(item.id, input, item.version) : api.create(input))}
      invalidate={[priceListKeys.all]}
      successMessage={t(item ? 'done.saved' : 'done.added')}
    />
  );
}
