'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ErrorCode,
  PASSWORD_MIN,
  type SetPasswordFormValues,
  setPasswordFormSchema,
  type SetPasswordTarget,
} from '@cafe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { ROUTES } from '@/config/routes';
import { ApiRequestError, errorMessage } from '@/lib/api/api-error';
import { useResetAfterLeave } from '@/lib/hooks/use-reset-after-leave';
import { useLocationHash } from '@/lib/hooks/use-location-hash';
import { authApi, authKeys, LOGIN_EMAIL_KEY } from '../api/auth.api';
import { FormAlert } from './form-alert';
import { PasswordField } from './password-field';

const isLinkInvalid = (error: unknown) =>
  error instanceof ApiRequestError && error.code === ErrorCode.SET_PASSWORD_LINK_INVALID;

/**
 * Đặt mật khẩu từ liên kết trong thư mời hoặc thư lấy lại mật khẩu. Mở trang chỉ kiểm liên kết, chưa tính là dùng: trình
 * quét thư mở liên kết trước cả người nhận.
 */
export function SetPasswordView() {
  const t = useTranslations('auth.setPassword');
  const tCommon = useTranslations('common');
  const token = useLocationHash();
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: authKeys.setPasswordLink(token),
    queryFn: () => authApi.checkSetPasswordLink(token ?? ''),
    enabled: !!token,
    retry: false,
    // Không kiểm lại khi quay lại tab: đang gõ mật khẩu mà form biến mất.
    staleTime: Infinity,
    gcTime: 0,
  });

  if (token === '' || isLinkInvalid(error)) return <InvalidLink />;
  if (token && data) return <SetPasswordForm token={token} target={data} />;
  if (error && !isFetching)
    return (
      <div className="space-y-4">
        <FormAlert message={errorMessage(error)} />
        <Button variant="outline" className="w-full" onClick={() => void refetch()}>
          {tCommon('retry')}
        </Button>
      </div>
    );
  return <p className="text-muted-foreground text-sm">{t('checking')}</p>;
}

function InvalidLink() {
  const t = useTranslations('auth');
  return (
    <div className="space-y-4">
      <FormAlert message={t('setPassword.invalid')} />
      <Button asChild className="w-full">
        <Link href={ROUTES.FORGOT_PASSWORD}>{t('setPassword.resend')}</Link>
      </Button>
      <Button asChild variant="outline" className="w-full">
        <Link href={ROUTES.LOGIN}>{t('login.title')}</Link>
      </Button>
    </div>
  );
}

function SetPasswordForm({ token, target }: { token: string; target: SetPasswordTarget }) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [linkDead, setLinkDead] = useState(false);
  const form = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;
  useResetAfterLeave(form);

  async function onSubmit({ newPassword }: SetPasswordFormValues) {
    try {
      await authApi.setPassword({ token, newPassword });
      queryClient.setQueryData(LOGIN_EMAIL_KEY, target.email);
      toast.success(t('setPassword.done'));
      router.replace(ROUTES.LOGIN);
    } catch (error) {
      if (isLinkInvalid(error)) setLinkDead(true);
      form.setError('root', { message: errorMessage(error) });
    }
  }

  if (linkDead) return <InvalidLink />;
  const busy = isSubmitting || isSubmitSuccessful;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormAlert message={errors.root?.message} />
        <div className="text-sm">
          <p className="font-medium">{target.fullName}</p>
          <p className="text-muted-foreground break-all">{target.email}</p>
        </div>
        {/* Cho trình quản lý mật khẩu lưu đúng tài khoản. */}
        <input type="email" autoComplete="username" value={target.email} readOnly hidden />
        <PasswordField
          form={form}
          name="newPassword"
          label={t('field.newPassword')}
          autoComplete="new-password"
          placeholder={t('field.passwordRule', { min: PASSWORD_MIN })}
        />
        <PasswordField
          form={form}
          name="confirmPassword"
          label={t('field.confirmPassword')}
          autoComplete="new-password"
        />
        <Button type="submit" size="lg" className="h-11 w-full" disabled={busy}>
          {busy ? tCommon('saving') : t('setPassword.submit')}
        </Button>
      </FieldGroup>
    </form>
  );
}
