'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { type DefaultValues, type FieldValues, useForm, type UseFormReturn } from 'react-hook-form';
import { DialogHeading } from '@/components/common/dialog-heading';
import { GuardedDialog } from '@/components/common/guarded-dialog';
import { StaleFormNotice } from '@/components/common/stale-version-notice';
import { Button } from '@/components/ui/button';
import { DialogContent, DialogFooter } from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { applyApiError } from '@/lib/api/use-form-error';
import { requestResolver } from '@/lib/forms/request-resolver';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { type PriceApi, priceListKeys } from '../api/price-list.api';

export interface PriceDialogProps<TItem> {
  /** Bỏ trống = thêm mới. */
  item?: TItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Khung chung của hộp thêm và sửa: kiểm ô nhập, lưu, báo lỗi, báo có người vừa sửa (spec 03 BR-7). */
export function PriceFormDialog<TForm extends FieldValues, TInput extends object>({
  item,
  open,
  onOpenChange,
  title,
  values,
  schema,
  toInput,
  api,
  children,
}: PriceDialogProps<{ id: string; version: string }> & {
  title: string;
  values: TForm;
  schema: Parameters<typeof requestResolver>[0];
  /** Nội dung form → dữ liệu gửi đi, kiểm bằng `schema`. */
  toInput: (values: TForm) => unknown;
  api: Pick<PriceApi<unknown, TInput>, 'create' | 'update'>;
  children: (form: UseFormReturn<TForm>) => ReactNode;
}) {
  const t = useTranslations('price-list');
  const tCommon = useTranslations('common');
  const form = useForm<TForm>({
    resolver: requestResolver<TForm>(schema, toInput),
    defaultValues: values as DefaultValues<TForm>,
    values,
  });
  const { isDirty, isSubmitting } = form.formState;
  const save = useToastMutation({
    mutationFn: (input: TInput) => (item ? api.update(item.id, input, item.version) : api.create(input)),
    successMessage: t(item ? 'done.saved' : 'done.added'),
    invalidate: [priceListKeys.all],
    handleError: false,
  });

  function change(next: boolean) {
    onOpenChange(next);
    if (!next) form.reset();
  }

  async function submit(entered: TForm) {
    try {
      // `requestResolver` vừa kiểm đúng nội dung này bằng `schema`.
      await save.mutateAsync(toInput(entered) as TInput);
      change(false);
    } catch (error) {
      applyApiError(error, form.setError, Object.keys(values));
    }
  }

  return (
    <GuardedDialog dirty={isDirty} open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeading title={title} />
        <form onSubmit={form.handleSubmit(submit)} noValidate>
          <FieldGroup>{children(form)}</FieldGroup>
          <StaleFormNotice form={form} />
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? tCommon('saving') : t('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </GuardedDialog>
  );
}
