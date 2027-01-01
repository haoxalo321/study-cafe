'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ChangePasswordInput, changePasswordSchema, PASSWORD_MIN } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { applyApiError } from '@/lib/api/use-form-error';
import { useResetAfterLeave } from '@/lib/hooks/use-reset-after-leave';
import { authApi } from '../api/auth.api';
import { PasswordField } from './password-field';

const FIELDS: (keyof ChangePasswordInput)[] = ['currentPassword', 'newPassword'];

/** Tự đổi mật khẩu. Phiên đang dùng được giữ, các thiết bị khác bị đăng xuất (spec 01 BR-6). */
export function ChangePasswordForm({ email }: { email: string }) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const { isSubmitting } = form.formState;
  useResetAfterLeave(form);

  async function onSubmit(values: ChangePasswordInput) {
    try {
      await authApi.changePassword(values);
      toast.success(t('changePassword.done'));
      form.reset();
    } catch (error) {
      applyApiError(error, form.setError, FIELDS);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {/* Cho trình quản lý mật khẩu lưu đúng tài khoản. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField
          form={form}
          name="currentPassword"
          label={t('field.currentPassword')}
          autoComplete="current-password"
        />
        <PasswordField
          form={form}
          name="newPassword"
          label={t('field.newPassword')}
          autoComplete="new-password"
          placeholder={t('field.passwordRule', { min: PASSWORD_MIN })}
        />
        <Button type="submit" className="self-start" disabled={isSubmitting}>
          {isSubmitting ? tCommon('saving') : t('changePassword.submit')}
        </Button>
      </FieldGroup>
    </form>
  );
}
