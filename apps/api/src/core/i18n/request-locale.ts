import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { DEFAULT_LOCALE, isLocale, type Locale, LOCALE_COOKIE } from '@cafe/shared';
import type { Request } from 'express';

/** Ngôn ngữ người gọi đã chọn. Không đọc `Accept-Language`: máy cài tiếng Anh vẫn đang xem trang tiếng Việt. */
export function localeOf(req: Pick<Request, 'cookies'>): Locale {
  const chosen = (req.cookies as Record<string, unknown> | undefined)?.[LOCALE_COOKIE];
  return isLocale(chosen) ? chosen : DEFAULT_LOCALE;
}

export const RequestLocale = createParamDecorator((_: unknown, context: ExecutionContext) =>
  localeOf(context.switchToHttp().getRequest<Request>()),
);
