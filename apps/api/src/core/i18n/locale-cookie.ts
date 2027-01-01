import {
  isLocale,
  type Locale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_FROM_ACCOUNT_COOKIE,
} from '@cafe/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../../config/env.js';
import { cookieOptions } from '../auth/session-cookie.js';

const options = (env: Env): CookieOptions => ({ ...cookieOptions(env), httpOnly: false });
const cookiesOf = (req: Request) => (req.cookies ?? {}) as Record<string, unknown>;

/**
 * Ngôn ngữ của tài khoản đi theo sang thiết bị khác. Tài khoản chưa chọn → giữ lựa chọn trên trình duyệt, bỏ ngôn ngữ còn
 * lại từ tài khoản khác.
 */
export function applyAccountLocale(req: Request, res: Response, locale: Locale | null, env: Env): void {
  if (locale) {
    const kept = { ...options(env), maxAge: LOCALE_COOKIE_MAX_AGE_SECONDS * 1000 };
    res.cookie(LOCALE_COOKIE, locale, kept);
    res.cookie(LOCALE_FROM_ACCOUNT_COOKIE, '1', kept);
  } else if (LOCALE_FROM_ACCOUNT_COOKIE in cookiesOf(req)) {
    res.clearCookie(LOCALE_COOKIE, options(env));
    res.clearCookie(LOCALE_FROM_ACCOUNT_COOKIE, options(env));
  }
}

/** Ngôn ngữ người dùng tự chọn trên trình duyệt này, không tính ngôn ngữ còn lại từ tài khoản vừa đăng xuất. */
export function chosenLocale(req: Request): Locale | null {
  const cookies = cookiesOf(req);
  const value = cookies[LOCALE_COOKIE];
  return isLocale(value) && !(LOCALE_FROM_ACCOUNT_COOKIE in cookies) ? value : null;
}
