import { ErrorCode } from '@cafe/shared';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError } from '../../common/errors/domain-error.js';
import { msg } from '../../common/i18n/msg.js';

/** Trình duyệt tự gắn, trang web không giả được. */
const FETCH_SITE_HEADER = 'sec-fetch-site';
/** `none`: người dùng tự mở, không do trang nào gửi. */
const TRUSTED_FETCH_SITES: readonly string[] = ['same-origin', 'none'];
const SAFE_METHODS: readonly string[] = ['GET', 'HEAD', 'OPTIONS'];

export class CrossSiteRequestError extends ForbiddenError {
  constructor() {
    super(ErrorCode.CROSS_SITE_REQUEST, msg('common.http.crossSite'));
  }
}

/**
 * Từ chối yêu cầu thay đổi dữ liệu do web khác gửi (CSRF), bổ sung cho cookie `SameSite=Lax`.
 *
 * Trình duyệt cũ không gửi `Sec-Fetch-Site` → xét `Origin`. Không có cả hai = không phải trình duyệt (smoke test), không
 * mang cookie của ai.
 */
export const rejectCrossSite =
  (webOrigin: string): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (SAFE_METHODS.includes(req.method)) return next();
    const fetchSite = req.get(FETCH_SITE_HEADER);
    if (fetchSite)
      return next(TRUSTED_FETCH_SITES.includes(fetchSite) ? undefined : new CrossSiteRequestError());
    const origin = req.get('origin');
    if (!origin) return next();
    next(isOwnOrigin(origin, webOrigin) ? undefined : new CrossSiteRequestError());
  };

const isOwnOrigin = (origin: string, webOrigin: string): boolean =>
  URL.canParse(origin) && new URL(origin).origin === new URL(webOrigin).origin;
