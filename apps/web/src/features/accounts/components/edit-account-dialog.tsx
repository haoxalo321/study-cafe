'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type AccountListItem, type UpdateAccountInput, updateAccountSchema } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { SelectField, TextField } from '@/components/common/form-field';
import { GuardedDialog } from '@/components/common/guarded-dialog';
import { StaleFormNotice } from '@/components/common/stale-version-notice';
import { Button } from '@/components/ui/button';
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { applyApiError } from '@/lib/api/use-form-error';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { accountKeys, accountsApi } from '../api/accounts.api';
import { useRoleOptions } from '../hooks/use-role-options';

const FIELDS: (keyof UpdateAccountInput)[] = ['fullName', 'role'];

/** Sửa họ tên, vai trò. Email không đổi sau khi tạo. Không tự đổi vai trò của mình được (spec 01 BR-12). */
export function EditAccountDialog({
  account,
  isSelf,
  open,
  onOpenChange,
}: {
  account: AccountListItem;
  isSelf: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('accounts');
  const tCommon = useTranslations('common');
  const roleOptions = useRoleOptions();
  const form = useForm<UpdateAccountInput>({
    resolver: zodResolver(updateAccountSchema),
    values: { fullName: account.fullName, role: account.role },
  });
  const { isDirty, isSubmitting } = form.formState;
  const update = useToastMutation({
    mutationFn: (values: UpdateAccountInput) => accountsApi.update(account.id, values, account.version),
    successMessage: t('done.updated'),
    invalidate: [accountKeys.all],
    handleError: false,
  });

  function change(next: boolean) {
    onOpenChange(next);
    if (!next) form.reset();
  }

  async function submit({ fullName, role }: UpdateAccountInput) {
    try {
      await update.mutateAsync(isSelf ? { fullName } : { fullName, role });
      change(false);
    } catch (error) {
      applyApiError(error, form.setError, FIELDS);
    }
  }

  return (
    <GuardedDialog dirty={isDirty} open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('edit.title')}</DialogTitle>
          <DialogDescription>{account.email}</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(submit)} noValidate>
          <FieldGroup>
            <TextField form={form} name="fullName" label={t('field.fullName')} />
            {!isSelf && <SelectField form={form} name="role" label={t('field.role')} options={roleOptions} />}
          </FieldGroup>
          <StaleFormNotice form={form} />
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? tCommon('saving') : t('edit.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </GuardedDialog>
  );
}
