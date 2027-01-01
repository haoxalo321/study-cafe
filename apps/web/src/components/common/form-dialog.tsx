'use client';

import type { QueryKey } from '@tanstack/react-query';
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

/** Hộp thoại mở từ nơi khác: nhận trạng thái mở và hàm đổi. */
export interface DialogControl {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Hộp thoại một form: kiểm ô nhập, lưu, báo lỗi ở đúng ô, hỏi khi đóng lúc đang nhập, báo có người vừa sửa. */
export function FormDialog<TForm extends FieldValues, TInput>({
  open,
  onOpenChange,
  title,
  help,
  values,
  schema,
  toInput,
  save,
  invalidate,
  successMessage,
  submitLabel,
  children,
}: DialogControl & {
  title: string;
  help?: ReactNode;
  values: TForm;
  schema: Parameters<typeof requestResolver>[0];
  /** Nội dung form → dữ liệu gửi đi, kiểm bằng `schema`. Bỏ trống khi hai bên giống nhau. */
  toInput?: (values: TForm) => unknown;
  save: (input: TInput) => Promise<unknown>;
  invalidate: QueryKey[];
  successMessage: string;
  submitLabel?: string;
  children: (form: UseFormReturn<TForm>) => ReactNode;
}) {
  const t = useTranslations('common');
  const inputOf = toInput ?? ((entered: TForm): unknown => entered);
  const form = useForm<TForm>({
    resolver: requestResolver<TForm>(schema, inputOf),
    defaultValues: values as DefaultValues<TForm>,
    values,
  });
  const { isDirty, isSubmitting } = form.formState;
  const mutation = useToastMutation({ mutationFn: save, successMessage, invalidate, handleError: false });

  function change(next: boolean) {
    onOpenChange(next);
    if (!next) form.reset();
  }

  async function submit(entered: TForm) {
    try {
      // `requestResolver` vừa kiểm đúng nội dung này bằng `schema`.
      await mutation.mutateAsync(inputOf(entered) as TInput);
      change(false);
    } catch (error) {
      applyApiError(error, form.setError, Object.keys(values));
    }
  }

  return (
    <GuardedDialog dirty={isDirty} open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeading title={title} help={help} />
        <form onSubmit={form.handleSubmit(submit)} noValidate>
          <FieldGroup>{children(form)}</FieldGroup>
          <StaleFormNotice form={form} />
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('saving') : (submitLabel ?? t('save'))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </GuardedDialog>
  );
}
