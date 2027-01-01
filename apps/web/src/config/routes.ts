import { WEB_ROUTES } from '@cafe/shared';

/** Nguồn duy nhất của đường dẫn trang web và query param dùng chung (luật no-magic-strings). */
export const ROUTES = {
  /** Trang mà email dẫn đến. */
  ...WEB_ROUTES,
  /** Trang mở ra sau khi đăng nhập: Giữ chỗ. */
  HOME: '/',
  /** Tài khoản của người đang đăng nhập. */
  ACCOUNT: '/account',
  FLOOR_PLAN: '/floor-plan',
  PRICE_LIST: '/price-list',
  ACCOUNTS: '/accounts',
  AUDIT_LOG: '/audit-log',
  SECURITY_LOG: '/security-log',
  EMAIL_LOG: '/email-log',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** Đường dẫn có tham số. */
export const auditLogDetailUrl = (id: string) => `${ROUTES.AUDIT_LOG}/${id}`;

/** Query param dùng ở nhiều nơi. */
export const QUERY_PARAM = {
  /** Trang cần quay lại sau khi đăng nhập. */
  NEXT: 'next',
} as const;

/** `/login?next=<path>`: `next` kèm query để bộ lọc còn nguyên sau khi đăng nhập. */
export function loginUrl(next?: string): string {
  return next && next !== ROUTES.HOME
    ? `${ROUTES.LOGIN}?${QUERY_PARAM.NEXT}=${encodeURIComponent(next)}`
    : ROUTES.LOGIN;
}
