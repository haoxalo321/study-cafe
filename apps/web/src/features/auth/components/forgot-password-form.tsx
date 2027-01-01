'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ForgotPasswordInput, forgotPasswordSchema, RESET_LINK_MINUTES } from '@cafe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { TextField } from '@/components/common/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { ROUTES } from '@/config/routes';
import { errorMessage } from '@/lib/api/api-error';
import { authApi, LOGIN_EMAIL_KEY } from '../api/auth.api';
import { FormAlert } from './form-alert';

/** Nhập email → "đã gửi". Có tài khoản hay không, màn hình trả lời như nhau (spec 01 BR-5). */
export function ForgotPasswordForm() {
  const t = useTranslations('auth');
  const queryClient = useQueryClient();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: queryClient.getQueryData<string>(LOGIN_EMAIL_KEY) ?? '' },
  });
  const { errors, isSubmitting } = form.formState;
  // Next giữ trang này ở dạng ẩn sau khi rời đi: mở lại thì bắt đầu lại, không hiện kết quả của lần trước.
  useLayoutEffect(() => () => setSentTo(null), []);

  async function onSubmit(values: ForgotPasswordInput) {
    try {
      await authApi.forgotPassword(values);
      queryClient.setQueryData(LOGIN_EMAIL_KEY, values.email);
      setSentTo(values.email);
    } catch (error) {
      form.setError('root', { message: errorMessage(error) });
    }
  }

  const backLink = (
    <Link
      href={ROUTES.LOGIN}
      className="text-muted-foreground hover:text-foreground block text-center text-sm underline-offset-4 hover:underline"
    >
      {t('forgot.backToLogin')}
    </Link>
  );

  if (sentTo)
    return (
      <div className="space-y-5 text-sm">
        <div role="status" className="flex items-start gap-3">
          <MailCheck className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{t('forgot.sent')}</p>
            <p className="text-muted-foreground break-all">{sentTo}</p>
            <p className="text-muted-foreground">{t('forgot.validity', { minutes: RESET_LINK_MINUTES })}</p>
          </div>
        </div>
        <div className="bg-muted/50 rounded-lg p-4">
          <p className="font-medium">{t('forgot.noEmail')}</p>
          <ul className="text-muted-foreground mt-2 list-disc space-y-1.5 pl-4">
            <li>{t('forgot.checkSpam')}</li>
            <li>{t('forgot.checkAddress')}</li>
            <li>{t('forgot.contact')}</li>
          </ul>
        </div>
        <Button variant="outline" className="w-full" onClick={() => setSentTo(null)}>
          {t('forgot.again')}
        </Button>
        {backLink}
      </div>
    );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormAlert message={errors.root?.message} />
        <TextField
          form={form}
          name="email"
          label={t('field.email')}
          type="email"
          autoComplete="username"
          placeholder={t('field.emailPlaceholder')}
        />
        <Button type="submit" size="lg" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? t('forgot.submitting') : t('forgot.submit')}
        </Button>
        {backLink}
      </FieldGroup>
    </form>
  );
}
