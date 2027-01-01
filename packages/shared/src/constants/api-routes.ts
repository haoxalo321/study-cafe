/**
 * Mọi đường dẫn API, dùng chung cho controller và web.
 * Controller: `@Get(API_ROUTES.ACCOUNT)` + `@Param(ROUTE_PARAM.ID)`. Web: `apiUrl(API_ROUTES.ACCOUNT, { id })`.
 */
export const API_PREFIX = 'api/v1';

export const ROUTE_PARAM = {
  ID: 'id',
} as const;

export const API_ROUTES = {
  HEALTH: 'health',
  HEALTH_READY: 'health/ready',

  AUTH_LOGIN: 'auth/login',
  AUTH_LOGOUT: 'auth/logout',
  AUTH_ME: 'auth/me',
  AUTH_FORGOT_PASSWORD: 'auth/forgot-password',
  AUTH_SET_PASSWORD: 'auth/set-password',
  AUTH_SET_PASSWORD_CHECK: 'auth/set-password/check',
  AUTH_CHANGE_PASSWORD: 'auth/change-password',
  AUTH_LOCALE: 'auth/locale',

  ACCOUNTS: 'accounts',
  ACCOUNT_COUNTS: 'accounts/counts',
  ACCOUNT: 'accounts/:id',
  ACCOUNT_LOCK: 'accounts/:id/lock',
  ACCOUNT_UNLOCK: 'accounts/:id/unlock',
  ACCOUNT_RESEND_INVITATION: 'accounts/:id/resend-invitation',

  AUDIT_LOGS: 'audit-logs',
  AUDIT_LOG: 'audit-logs/:id',
  SECURITY_LOGS: 'security-logs',
  EMAIL_LOGS: 'email-logs',
  EMAIL_LOG_RESEND: 'email-logs/:id/resend',

  TICKET_TYPES: 'ticket-types',
  TICKET_TYPE: 'ticket-types/:id',
  TICKET_TYPE_STOP: 'ticket-types/:id/stop-selling',
  TICKET_TYPE_RESUME: 'ticket-types/:id/resume-selling',
  EXTRA_ITEMS: 'extra-items',
  EXTRA_ITEM: 'extra-items/:id',
  EXTRA_ITEM_STOP: 'extra-items/:id/stop-selling',
  EXTRA_ITEM_RESUME: 'extra-items/:id/resume-selling',

  FLOOR_PLAN: 'floor-plan',
  FLOOR_PLAN_SAMPLE: 'floor-plan/sample',
  FLOOR_PLAN_SEATS: 'floor-plan/seats',
  ZONES: 'zones',
  ZONE: 'zones/:id',
  SEAT_TYPES: 'seat-types',
  SEAT_TYPE: 'seat-types/:id',
  SEAT_PAUSE: 'seats/:id/pause',
  SEAT_RESUME: 'seats/:id/resume',

  BOOKINGS: 'bookings',
  BOOKING_DAILY_TOTALS: 'bookings/daily-totals',
  BOOKING: 'bookings/:id',
  BOOKING_ARRIVE: 'bookings/:id/arrive',
  BOOKING_CANCEL: 'bookings/:id/cancel',
  BOOKING_NO_SHOW: 'bookings/:id/no-show',
  BOOKING_REOPEN: 'bookings/:id/reopen',

  /** Vercel Cron gọi mỗi ngày. */
  JOB_RETENTION: 'jobs/retention',
} as const;

export type ApiRoute = (typeof API_ROUTES)[keyof typeof API_ROUTES];
export type RouteParams = Partial<Record<(typeof ROUTE_PARAM)[keyof typeof ROUTE_PARAM], string>>;

/** Đường dẫn đầy đủ `/api/v1/...` với tham số đã thay. Thiếu tham số → ném lỗi (lỗi lập trình). */
export function apiUrl(route: ApiRoute, params: RouteParams = {}): string {
  const path = route.replace(/:(\w+)/g, (_, name: string) => {
    const value = params[name as keyof RouteParams];
    if (value === undefined) throw new Error(`Thiếu tham số "${name}" cho route ${route}`);
    return encodeURIComponent(value);
  });
  return `/${API_PREFIX}/${path}`;
}
