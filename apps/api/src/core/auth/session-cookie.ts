import { SESSION_COOKIE } from '@cafe/shared';
import type { CookieOptions, Request, Response } from 'express';
import { type Env } from '../../config/env.js';

type CookieEnv = Pick<Env, 'COOKIE_SECURE' | 'NODE_ENV'>;

export const cookieOptions = (env: CookieEnv): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.COOKIE_SECURE ?? env.NODE_ENV === 'production',
  path: '/',
});

export function sessionTokenOf(req: Pick<Request, 'cookies'>): string | undefined {
  const token = (req.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
  return typeof token === 'string' && token ? token : undefined;
}

export function setSessionCookie(res: Response, token: string, expires: Date, env: CookieEnv): void {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(env), expires });
}

export function clearSessionCookie(res: Response, env: CookieEnv): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions(env));
}
