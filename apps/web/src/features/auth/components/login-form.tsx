'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type CurrentUser, type LoginInput, loginSchema } from '@cafe/shared';
import { ArrowRight, Loader2, Lock, Mail } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/config/routes';
import { ApiRequestError, errorMessage } from '@/lib/api/api-error';
import { enterApp } from '@/lib/auth/enter-app';
import { useResetAfterLeave } from '@/lib/hooks/use-reset-after-leave';
import { FormAlert } from './form-alert';
import { PasswordInput } from './password-input';
import { authApi, LOGIN_EMAIL_KEY } from '../api/auth.api';

const FIELDS: (keyof LoginInput)[] = ['email', 'password'];
/** `z-10`: trình duyệt tự điền thì ô có nền đục, icon phải nằm trên ô mới không bị che. */
const FIELD_ICON_CLASS =
  'text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2';

/** Chỉ cho phép quay lại đường dẫn nội bộ — chống open redirect qua ?next=. */
function safeNext(next: string | null): string | null {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
}

export function LoginForm({
  next,
  signedIn,
}: {
  next: string | null;
  /** Người đang đăng nhập ở trình duyệt này. */
  signedIn: CurrentUser | null;
}) {
  const t = useTranslations('auth');
  // Id không cố định: Next giữ trang vừa rời ở dạng ẩn (đổi ngôn ngữ là một trang khác), trùng id thì nhãn trỏ nhầm sang ô ẩn.
  const emailId = useId();
  const passwordId = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    // Vừa đặt mật khẩu từ liên kết trong email thì điền sẵn email.
    defaultValues: { email: queryClient.getQueryData<string>(LOGIN_EMAIL_KEY) ?? '', password: '' },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;
  useResetAfterLeave(form);
  const target = safeNext(next) ?? ROUTES.HOME;
  // Đang đăng nhập thì vào thẳng. Vừa đặt mật khẩu qua email thì ở lại: có thể là tài khoản khác.
  const enters = signedIn !== null && !queryClient.getQueryData<string>(LOGIN_EMAIL_KEY);
  useEffect(() => {
    if (enters) router.replace(target);
  }, [enters, router, target]);

  async function onSubmit(values: LoginInput) {
    try {
      await authApi.login(values);
      // Đăng nhập đè phiên cũ (không qua đăng xuất) → bỏ dữ liệu đã tải của người trước, tránh hiện nhầm dữ liệu.
      queryClient.clear();
      enterApp(target);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        for (const d of error.details) {
          if ((FIELDS as string[]).includes(d.field))
            form.setError(d.field as keyof LoginInput, { message: d.message });
        }
      }
      form.setError('root', { message: errorMessage(error) });
    }
  }

  // Đăng nhập thành công: giữ trạng thái chờ tới khi chuyển trang xong.
  const busy = isSubmitting || isSubmitSuccessful;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormAlert message={errors.root?.message} />
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor={emailId}>{t('field.email')}</FieldLabel>
          <div className="relative">
            <Mail className={FIELD_ICON_CLASS} aria-hidden />
            <Input
              id={emailId}
              type="email"
              autoComplete="username"
              placeholder={t('field.emailPlaceholder')}
              className="h-11 pl-9"
              {...form.register('email')}
            />
          </div>
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor={passwordId}>{t('field.password')}</FieldLabel>
          <div className="relative">
            <Lock className={FIELD_ICON_CLASS} aria-hidden />
            <PasswordInput
              id={passwordId}
              autoComplete="current-password"
              className="h-11 pl-9"
              {...form.register('password')}
            />
          </div>
          <FieldError errors={[errors.password]} />
          <Link
            href={ROUTES.FORGOT_PASSWORD}
            // Mang theo email vừa gõ để không phải nhập lại.
            onClick={() => queryClient.setQueryData(LOGIN_EMAIL_KEY, form.getValues('email'))}
            className="text-primary w-auto! self-end text-sm font-medium underline-offset-4 hover:underline"
          >
            {t('login.forgot')}
          </Link>
        </Field>
        <Button type="submit" size="lg" className="h-11 w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden />}
          {busy ? t('login.submitting') : t('login.submit')}
          {!busy && <ArrowRight aria-hidden />}
        </Button>
      </FieldGroup>
    </form>
  );
}
