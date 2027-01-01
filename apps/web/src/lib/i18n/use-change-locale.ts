'use client';

import {
  API_ROUTES,
  apiUrl,
  type Locale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_FROM_ACCOUNT_COOKIE,
  type UpdateLocaleInput,
} from '@cafe/shared';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { apiRequest } from '@/lib/api/http-client';
import { toastError } from './message-text';

/** Chưa đăng nhập: nhớ trên trình duyệt này, lần đăng nhập đầu tiên sẽ lưu vào tài khoản. */
function rememberInBrowser(locale: Locale): void {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  const write = (name: string, value: string, maxAge: number) => {
    document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; samesite=lax${secure}`;
  };
  write(LOCALE_COOKIE, locale, LOCALE_COOKIE_MAX_AGE_SECONDS);
  write(LOCALE_FROM_ACCOUNT_COOKIE, '', 0);
}

/** Đổi ngôn ngữ của trang đang mở, địa chỉ giữ nguyên. `signedIn`: lưu vào tài khoản, API tự đặt cookie. */
export function useChangeLocale({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = (locale: Locale) =>
    startTransition(async () => {
      try {
        const body: UpdateLocaleInput = { locale };
        if (signedIn) await apiRequest<void>(apiUrl(API_ROUTES.AUTH_LOCALE), { method: 'PATCH', body });
        else rememberInBrowser(locale);
        router.refresh();
      } catch (error) {
        toastError(error);
      }
    });

  return { change, pending };
}
