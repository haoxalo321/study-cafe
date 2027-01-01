import { WEB_ROUTES } from '@cafe/shared';

/** Nguồn duy nhất của đường dẫn trang web và query param dùng chung (luật no-magic-strings). */
export const ROUTES = {
  /** Trang mà email dẫn đến. */
  ...WEB_ROUTES,
  /** Trang mở ra sau khi đăng nhập. */
  HOME: '/',
  BOOKINGS: '/bookings',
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

/** Tham số trên địa chỉ cho biết đang mở màn hình con nào của trang. Mỗi lúc chỉ mở một. */
export const SUB_PAGE = { EDIT: 'edit', MOVE: 'move' } as const;
export type SubPage = (typeof SUB_PAGE)[keyof typeof SUB_PAGE];
/** Đang thêm bản ghi mới, đứng ở chỗ của id. */
export const NEW_RECORD = 'new';

/** Query param dùng ở nhiều nơi. */
export const QUERY_PARAM = {
  /** Ngày đang xem ở trang Giữ chỗ. */
  DATE: 'date',
  /** Lượt giữ cần xem trên sơ đồ. */
  ON_MAP: 'map',
  /** Trang cần quay lại sau khi đăng nhập. */
  NEXT: 'next',
} as const;

/** Trang Giữ chỗ, mở đúng ngày, biểu mẫu hoặc lượt cần xem. */
export const bookingsUrl = (
  query: Partial<Record<SubPage | typeof QUERY_PARAM.DATE | typeof QUERY_PARAM.ON_MAP, string>>,
) => `${ROUTES.BOOKINGS}?${new URLSearchParams(query).toString()}`;

/** `/login?next=<path>`: `next` kèm query để bộ lọc còn nguyên sau khi đăng nhập. */
export function loginUrl(next?: string): string {
  return next && next !== ROUTES.HOME
    ? `${ROUTES.LOGIN}?${QUERY_PARAM.NEXT}=${encodeURIComponent(next)}`
    : ROUTES.LOGIN;
}
