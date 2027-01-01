'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type CreateAccountInput, createAccountSchema, Role } from '@cafe/shared';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { DialogHeading } from '@/components/common/dialog-heading';
import { SelectField, TextField } from '@/components/common/form-field';
import { GuardedDialog } from '@/components/common/guarded-dialog';
import { Button } from '@/components/ui/button';
import { DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { applyApiError } from '@/lib/api/use-form-error';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { accountKeys, accountsApi } from '../api/accounts.api';
import { useRoleOptions } from '../hooks/use-role-options';

const FIELDS: (keyof CreateAccountInput)[] = ['fullName', 'email', 'role'];

export function AddAccountDialog() {
  const t = useTranslations('accounts');
  const roleOptions = useRoleOptions();
  const [open, setOpen] = useState(false);
  const form = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { fullName: '', email: '', role: Role.STAFF },
  });
  const { isDirty, isSubmitting } = form.formState;
  const create = useToastMutation({
    mutationFn: accountsApi.create,
    invalidate: [accountKeys.all],
    handleError: false,
    // Email lỗi thì tài khoản vẫn đã tạo (spec 01 BR-4).
    onSuccess: ({ invitationSent }) =>
      invitationSent ? toast.success(t('done.added')) : toast.warning(t('done.addedNoEmail')),
  });

  function change(next: boolean) {
    setOpen(next);
    if (!next) form.reset();
  }

  async function submit(values: CreateAccountInput) {
    try {
      await create.mutateAsync(values);
      change(false);
    } catch (error) {
      applyApiError(error, form.setError, FIELDS);
    }
  }

  return (
    <GuardedDialog dirty={isDirty} open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          {t('add.title')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeading title={t('add.title')} help={t('add.help')} />
        <form onSubmit={form.handleSubmit(submit)} noValidate>
          <FieldGroup>
            <TextField form={form} name="fullName" label={t('field.fullName')} />
            <TextField form={form} name="email" label={t('field.email')} type="email" />
            <SelectField form={form} name="role" label={t('field.role')} options={roleOptions} />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('add.submitting') : t('add.title')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </GuardedDialog>
  );
}
